import uuid
from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError

from apps.catalog.models import ProductVariant
from apps.promotions.services import validate_and_calculate_discount
from apps.storefront.services import get_active_sale_banners, get_effective_variant_price

from .models import Cart, CartItem


def _parse_session_token(raw_token: str | None) -> uuid.UUID | None:
    if not raw_token:
        return None
    try:
        return uuid.UUID(str(raw_token))
    except ValueError as exc:
        raise ValidationError({"cart_token": "Invalid X-Cart-Token UUID."}) from exc


def _cart_queryset():
    return Cart.objects.select_related("coupon").prefetch_related(
        "items__variant__product__media",
    )


def get_or_create_cart(user, raw_session_token: str | None) -> tuple[Cart, uuid.UUID | None]:
    """Return the active Cart for an authenticated user or guest X-Cart-Token."""
    if user and user.is_authenticated:
        cart, _ = _cart_queryset().get_or_create(user=user)
        return cart, None

    token = _parse_session_token(raw_session_token) or uuid.uuid4()
    cart, _ = _cart_queryset().get_or_create(session_token=token)
    return cart, token


def calculate_cart_totals(cart: Cart) -> dict[str, Decimal]:
    """Compute subtotal, discount, and total server-side."""
    cart_items = list(cart.items.select_related("variant__product__category").all())
    active_banners = get_active_sale_banners()
    subtotal = sum(
        (
            get_effective_variant_price(item.variant, active_banners) * item.quantity
            for item in cart_items
        ),
        Decimal("0.00"),
    )
    discount = Decimal("0.00")
    if cart.coupon and subtotal > Decimal("0.00"):
        try:  # _ ley coupon object ignore garxa and discount matra chahincha.
            _, discount = validate_and_calculate_discount(
                cart.coupon.code,
                subtotal,
                items=[(item.variant, item.quantity) for item in cart_items],
                user_email=cart.user.email if cart.user_id else None,
            )
        except ValidationError:
            cart.coupon = None
            cart.save(update_fields=["coupon"])
    total = max(subtotal - discount, Decimal("0.00"))
    return {"subtotal": subtotal, "discount": discount, "total": total}


@transaction.atomic
def add_or_update_item(
    cart: Cart,
    variant_id: str,
    quantity: int,
    *,
    increment: bool = True,
) -> CartItem:
    """Add a variant to the cart or update its quantity while enforcing stock limits."""
    variant = get_object_or_404(
        ProductVariant.objects.select_related("product"),
        pk=variant_id,
        product__is_active=True,
    )
    item = CartItem.objects.filter(cart=cart, variant=variant).first()
    next_qty = (item.quantity + quantity) if (item and increment) else quantity

    if next_qty < 1:
        raise ValidationError({"quantity": "Quantity must be at least 1."})
    if not variant.is_preorder and next_qty > variant.stock_qty:
        raise ValidationError(
            {"quantity": f"Only {variant.stock_qty} item(s) available in stock."}
        )

    if item:
        item.quantity = next_qty
        item.save(update_fields=["quantity", "updated_at"])
        return item

    return CartItem.objects.create(cart=cart, variant=variant, quantity=next_qty)


@transaction.atomic
def merge_guest_cart(user, raw_session_token: str | None) -> Cart:
    """Merge a guest cart into the authenticated user's cart, capping at stock_qty."""
    user_cart, _ = get_or_create_cart(user, None)
    token = _parse_session_token(raw_session_token)
    if not token:
        return user_cart

    guest_cart = _cart_queryset().filter(session_token=token).first()
    if not guest_cart:
        return user_cart

    for guest_item in guest_cart.items.all():
        variant = guest_item.variant
        existing = CartItem.objects.filter(cart=user_cart, variant=variant).first()
        combined_qty = (existing.quantity if existing else 0) + guest_item.quantity
        capped_qty = (
            combined_qty
            if variant.is_preorder
            else min(combined_qty, variant.stock_qty)
        )
        if capped_qty < 1:
            continue
        if existing:
            existing.quantity = capped_qty
            existing.save(update_fields=["quantity", "updated_at"])
        else:
            CartItem.objects.create(cart=user_cart, variant=variant, quantity=capped_qty)

    if guest_cart.coupon and not user_cart.coupon:
        user_cart.coupon = guest_cart.coupon
        user_cart.save(update_fields=["coupon", "updated_at"])

    guest_cart.delete()
    return _cart_queryset().get(pk=user_cart.pk)