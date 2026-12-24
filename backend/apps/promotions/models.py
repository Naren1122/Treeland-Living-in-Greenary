from decimal import Decimal  # for money value in ecommerce instead of float.

from django.core.validators import MinValueValidator  # prevents 0 or negative value for discounts.
from django.db import models

from apps.core.models import TimeStampedModel, UUIDModel

WELCOME_COUPON_CODE = "WELCOME10"


class Coupon(UUIDModel, TimeStampedModel):
    """Discount coupon code with type, minimum spend, expiry, and usage limits."""

    class DiscountType(models.TextChoices):
        PERCENT = "percent", "Percentage (%)" # 20% off . 
        FIXED = "fixed", "Fixed Amount ($)" # $20 discount.

    # stores the promo code the user types("SPRING15"), which has to be unique.
    code = models.CharField(max_length=40, unique=True, db_index=True)
    discount_type = models.CharField(
        max_length=16,
        choices=DiscountType.choices, 
        default=DiscountType.PERCENT,
    )
    discount_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    min_spend = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    max_uses = models.PositiveIntegerField(null=True, blank=True)
    used_count = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(null=True, blank=True, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    category = models.ForeignKey(
        "catalog.Category",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="coupons",
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["code", "is_active"]),
        ]

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.code} ({self.discount_type}: {self.discount_value})"