from collections.abc import Iterable
from decimal import ROUND_HALF_UP, Decimal

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.notifications.models import NewsletterSubscriber

from .models import Coupon

WELCOME_COUPON_CODE = "WELCOME10"


def validate_and_calculate_discount(
    code: str,
    subtotal: Decimal,
    items: Iterable[tuple[object, int]] | None = None,
    user_email: str | None = None,
) -> tuple[Coupon, Decimal]:
    """Validate a coupon code against the cart/category items and return (coupon, discount)."""
    normalized_code = code.strip().upper()
    if not normalized_code:
        raise ValidationError({"code": "Coupon code is required."})

    coupon = (
        Coupon.objects.select_related("category")
        .filter(code=normalized_code, is_active=True)
        .first()
    )
    if coupon is None:
        raise ValidationError({"code": "Invalid or inactive coupon code."})

    if coupon.code == WELCOME_COUPON_CODE:
        normalized_email = (user_email or "").strip().lower()
        is_subscribed = bool(
            normalized_email
            and NewsletterSubscriber.objects.filter(
                email=normalized_email, is_active=True
            ).exists()
        )
        if not is_subscribed:
            raise ValidationError(
                {
                    "code": (
                        "You have not subscribed to our newsletter. "
                       
                    )
                }
            )

    if coupon.expires_at and coupon.expires_at <= timezone.now():
        raise ValidationError({"code": "This coupon has expired."})

    if coupon.max_uses is not None and coupon.used_count >= coupon.max_uses:
        raise ValidationError({"code": "This coupon has reached its usage limit."})

    target_subtotal = subtotal
    if coupon.category_id is not None and items is not None:
        target_subtotal = sum(
            (
                variant.price * qty
                for variant, qty in items
                if variant.product.category_id == coupon.category_id
                or variant.product.category.parent_id == coupon.category_id
            ),
            Decimal("0.00"),
        )
        if target_subtotal <= Decimal("0.00"):
            raise ValidationError(
                {"code": f"This coupon only applies to {coupon.category.name}."}
            )

    if target_subtotal < coupon.min_spend:
        raise ValidationError(
            {"code": f"Minimum spend of ${coupon.min_spend} is required for this coupon."}
        )

    if coupon.discount_type == Coupon.DiscountType.PERCENT:
        raw_discount = (target_subtotal * coupon.discount_value) / Decimal("100")
    else:
        raw_discount = coupon.discount_value

    discount = min(raw_discount, target_subtotal).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    return coupon, discount
