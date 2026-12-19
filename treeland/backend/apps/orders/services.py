from decimal import Decimal

from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.cart.models import Cart
from apps.catalog.models import ProductVariant
from apps.promotions.models import Coupon
from apps.promotions.services import validate_and_calculate_discount
from apps.storefront.services import get_active_sale_banners, get_effective_variant_price

from .models import CouponUsage, Order, OrderItem


# check if logged in user has already used the promo code or not.
def _assert_coupon_available(coupon: Coupon, user) -> None:
    # internal helper function ley kei return gardina, if valid just pass.
    if user and user.is_authenticated:
        if CouponUsage.objects.filter(coupon=coupon, user=user).exists():
            raise ValidationError({"coupon": "You have already used this promo code."})


# race condition handle: suppose 1 item in stock, user A and B order at same time ->
# Order pass (oversell), so it handles this issue.
def _deduct_stock_for_items(items_with_qty: list[tuple[str, int]]) -> None:
    """Lock ProductVariant rows in deterministic order and deduct stock_qty."""
    variant_ids = sorted({str(vid) for vid, _ in items_with_qty})  # handles the deadlock
    locked_variants = {
        str(v.pk): v
        for v in ProductVariant.objects.select_for_update()
        .select_related("product")
        .filter(pk__in=variant_ids)
        .order_by("pk")
    }

    for variant_id, qty in items_with_qty:
        variant = locked_variants.get(str(variant_id))
        if not variant or not variant.product.is_active:
            raise ValidationError({"cart": "One of the items in your cart is no longer available."})
        if not variant.is_preorder and variant.stock_qty < qty:
            raise ValidationError(
                {"stock": f"Insufficient stock for {variant.product.title} ({variant.sku})."}
            )
        if not variant.is_preorder:
            variant.stock_qty -= qty
            variant.save(update_fields=["stock_qty", "updated_at"])


# once the order is confirmed safely count the coupon usage.
def _record_coupon_usage(order: Order) -> None:
    """Atomically increment Coupon.used_count and record per-user CouponUsage."""
    if not order.coupon_id:
        return

    # coupon lock garcha, so 2 jana le ekai ms ma last coupon slot lina nasakos.
    coupon = Coupon.objects.select_for_update().get(pk=order.coupon_id)
    if coupon.max_uses is not None and coupon.used_count >= coupon.max_uses:
        raise ValidationError({"coupon": "This coupon has reached its usage limit."})
    coupon.used_count += 1
    coupon.save(update_fields=["used_count", "updated_at"])

    if order.user_id:
        CouponUsage.objects.get_or_create(
            coupon=coupon,
            user_id=order.user_id,
            defaults={"order": order},
        )


def _clear_cart(cart: Cart | None) -> None:
    if not cart:
        return
    cart.items.all().delete()
    if cart.coupon_id:
        cart.coupon = None
        cart.save(update_fields=["coupon", "updated_at"])


# for placing order....
@transaction.atomic
def create_checkout_order(
    cart: Cart | None,
    user,
    shipping_data: dict,
    variant_id=None,
    quantity: int = 1,
) -> Order:
    """Create a confirmed COD Order from Cart or a direct Buy Now variant."""
    is_buy_now = variant_id is not None

    if is_buy_now:
        variant = (
            ProductVariant.objects.select_related("product")
            .filter(pk=variant_id, product__is_active=True)
            .first()
        )
        if not variant:
            raise ValidationError({"variant_id": "Selected product is no longer available."})
        line_items: list[tuple[ProductVariant, int]] = [(variant, quantity)]
    else:
        cart_items = (
            list(cart.items.select_related("variant__product__category").all())
            if cart
            else []
        )
        if not cart_items:
            raise ValidationError({"cart": "Your cart is empty."})
        line_items = [(item.variant, item.quantity) for item in cart_items]

    active_banners = get_active_sale_banners()
    effective_prices = {
        variant.pk: get_effective_variant_price(variant, active_banners)
        for variant, _ in line_items
    }
    subtotal = sum(
        (effective_prices[variant.pk] * qty for variant, qty in line_items),
        Decimal("0.00"),
    )
    discount = Decimal("0.00")
    applied_coupon = None
    explicit_code = (shipping_data.get("coupon_code") or "").strip()
    coupon_code_to_apply = explicit_code or (
        cart.coupon.code if (not is_buy_now and cart and cart.coupon) else ""
    )
    if coupon_code_to_apply:
        user_email = (
            user.email
            if (user and user.is_authenticated)
            else shipping_data.get("email")
        )
        applied_coupon, discount = validate_and_calculate_discount(
            coupon_code_to_apply,
            subtotal,
            items=line_items,
            user_email=user_email,
        )
        _assert_coupon_available(applied_coupon, user)

    total = max(subtotal - discount, Decimal("0.00"))
    order = Order.objects.create(
        user=user if (user and user.is_authenticated) else None,
        email=shipping_data["email"],
        shipping_full_name=shipping_data["shipping_full_name"],
        shipping_phone=shipping_data["shipping_phone"],
        shipping_street_line_1=shipping_data["shipping_street_line_1"],
        shipping_street_line_2=shipping_data.get("shipping_street_line_2", ""),
        shipping_city=shipping_data["shipping_city"],
        shipping_state=shipping_data["shipping_state"],
        shipping_postal_code=shipping_data["shipping_postal_code"],
        shipping_country=shipping_data["shipping_country"],
        payment_method=Order.PaymentMethod.COD,
        status=Order.Status.CONFIRMED,
        coupon=applied_coupon,
        coupon_code=applied_coupon.code if applied_coupon else "",
        subtotal=subtotal,
        discount=discount,
        total=total,
    )

    OrderItem.objects.bulk_create(
        [
            OrderItem(
                order=order,
                variant=variant,
                product_title=variant.product.title,
                sku=variant.sku,
                pot_color=variant.pot_color,
                size=variant.size,
                unit_price=effective_prices[variant.pk],
                quantity=qty,
                line_total=effective_prices[variant.pk] * qty,
            )
            for variant, qty in line_items
        ]
    )

    items_with_qty = [(str(variant.pk), qty) for variant, qty in line_items]
    _deduct_stock_for_items(items_with_qty)
    _record_coupon_usage(order)
    if not is_buy_now:
        _clear_cart(cart)
    return order


@transaction.atomic
def cancel_order(order: Order) -> Order:
    """Cancel a confirmed order, restore variant stock, and revert coupon usage."""
    locked_order = (
        Order.objects.select_for_update()
        .prefetch_related("items")
        .get(pk=order.pk)
    )
    if locked_order.status != Order.Status.CONFIRMED:
        raise ValidationError({"status": "Only confirmed orders can be cancelled."})

    items = [item for item in locked_order.items.all() if item.variant_id is not None]
    variant_ids = sorted({str(item.variant_id) for item in items})
    locked_variants = {
        str(v.pk): v
        for v in ProductVariant.objects.select_for_update()
        .filter(pk__in=variant_ids)
        .order_by("pk")
    }
    for item in items:
        variant = locked_variants.get(str(item.variant_id))
        if variant and not variant.is_preorder:
            variant.stock_qty += item.quantity
            variant.save(update_fields=["stock_qty", "updated_at"])

    if locked_order.coupon_id:
        coupon = Coupon.objects.select_for_update().get(pk=locked_order.coupon_id)
        if coupon.used_count > 0:
            coupon.used_count -= 1
            coupon.save(update_fields=["used_count", "updated_at"])
        CouponUsage.objects.filter(order=locked_order).delete()

    locked_order.status = Order.Status.CANCELLED
    locked_order.save(update_fields=["status", "updated_at"])
    return locked_order


_ALLOWED_ADMIN_TRANSITIONS: dict[str, set[str]] = {
    Order.Status.CONFIRMED: {
        Order.Status.SHIPPED,
        Order.Status.DELIVERED,
        Order.Status.CANCELLED,
    },
    Order.Status.SHIPPED: {Order.Status.DELIVERED},
    Order.Status.DELIVERED: set(),
    Order.Status.CANCELLED: set(),
}


@transaction.atomic
def update_order_status_by_admin(order: Order, new_status: str) -> Order:
    """Transition order status along allowed fulfillment steps."""
    if new_status == Order.Status.CANCELLED:
        return cancel_order(order)

    locked_order = Order.objects.select_for_update().get(pk=order.pk)
    allowed = _ALLOWED_ADMIN_TRANSITIONS.get(locked_order.status, set())
    if new_status not in allowed:
        raise ValidationError(
            {"status": f"Cannot change order from '{locked_order.status}' to '{new_status}'."}
        )

    locked_order.status = new_status
    locked_order.save(update_fields=["status", "updated_at"])
    return locked_order
