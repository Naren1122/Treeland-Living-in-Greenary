from decimal import ROUND_HALF_UP, Decimal

from django.db.models import Q
from django.utils import timezone

from .models import Banner


def get_active_sale_banners() -> list[Banner]:
    """Return active, non-expired banners that have a sale discount."""
    now = timezone.now()
    return list(
        Banner.objects.select_related("category")
        .filter(is_active=True, discount_percent__gt=Decimal("0.00"))
        .filter(Q(ends_at__isnull=True) | Q(ends_at__gt=now))
    )


def get_effective_variant_price(variant, active_banners: list[Banner] | None = None) -> Decimal:
    """Return variant price after applying the highest matching active banner discount."""
    banners = active_banners if active_banners is not None else get_active_sale_banners()
    if not banners:
        return variant.price

    product_category_id = variant.product.category_id
    product_parent_id = getattr(variant.product.category, "parent_id", None)

    best_discount = Decimal("0.00")
    for banner in banners:
        applies = (
            banner.category_id is None
            or banner.category_id == product_category_id
            or banner.category_id == product_parent_id
        )
        if applies and banner.discount_percent > best_discount:
            best_discount = banner.discount_percent

    if best_discount <= Decimal("0.00"):
        return variant.price

    return (
        variant.price * (Decimal("100.00") - best_discount) / Decimal("100.00")
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
