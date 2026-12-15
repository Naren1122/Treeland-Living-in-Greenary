from decimal import ROUND_HALF_UP, Decimal

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import Coupon


def validate_and_calculate_discount(code: str, subtotal: Decimal) -> tuple[Coupon, Decimal]:
    """Validate a coupon code against the cart subtotal and return (coupon, discount_amount)."""
    normalized_code = code.strip().upper()
    if not normalized_code:
        raise ValidationError({"code": "Coupon code is required."})

    coupon = Coupon.objects.filter(code=normalized_code, is_active=True).first()
    if coupon is None:
        raise ValidationError({"code": "Invalid or inactive coupon code."})

    if coupon.expires_at and coupon.expires_at <= timezone.now():
        raise ValidationError({"code": "This coupon has expired."})

    if coupon.max_uses is not None and coupon.used_count >= coupon.max_uses:
        raise ValidationError({"code": "This coupon has reached its usage limit."})

    if subtotal < coupon.min_spend:
        raise ValidationError(
            {"code": f"Minimum spend of ${coupon.min_spend} is required for this coupon."}
        )

    if coupon.discount_type == Coupon.DiscountType.PERCENT:
        raw_discount = (subtotal * coupon.discount_value) / Decimal("100")
    else:
        raw_discount = coupon.discount_value

    discount = min(raw_discount, subtotal).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return coupon, discount