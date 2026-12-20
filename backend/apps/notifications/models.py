from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.catalog.models import ProductVariant
from apps.core.models import TimeStampedModel, UUIDModel
from apps.promotions.models import WELCOME_COUPON_CODE


class BackInStockAlert(UUIDModel, TimeStampedModel):
    """Subscription for an email notification when an out-of-stock variant restocks."""

    variant = models.ForeignKey(
        ProductVariant,
        on_delete=models.CASCADE,
        related_name="stock_alerts",
    )
    email = models.EmailField(db_index=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="stock_alerts",
    )
    is_notified = models.BooleanField(default=False, db_index=True)
    is_read = models.BooleanField(default=False, db_index=True)
    notified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["variant", "email"],
                condition=Q(is_notified=False),
                name="unique_active_stock_alert_per_variant_email",
            )
        ]

    def save(self, *args, **kwargs):
        self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        status = "Notified" if self.is_notified else "Waiting"
        return f"{self.email} -> {self.variant.sku} ({status})"


class NewsletterSubscriber(UUIDModel, TimeStampedModel):
    """Footer newsletter subscriber receiving the WELCOME10 discount code."""

    email = models.EmailField(unique=True, db_index=True)
    is_active = models.BooleanField(default=True)
    welcome_coupon_code = models.CharField(max_length=40, default=WELCOME_COUPON_CODE)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.email   