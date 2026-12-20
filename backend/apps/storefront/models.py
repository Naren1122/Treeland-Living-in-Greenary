from decimal import Decimal

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.catalog.models import Category, Product
from apps.core.models import TimeStampedModel, UUIDModel


class Banner(UUIDModel, TimeStampedModel):
    """Homepage hero carousel slide with optional flash-sale promo and countdown."""

    title = models.CharField(max_length=160)
    subtitle = models.CharField(max_length=255, blank=True)
    image_url = models.URLField()
    cta_text = models.CharField(max_length=60, default="Shop Now")
    cta_link = models.CharField(max_length=255, default="/collections/all")
    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="banners",
    )
    discount_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00")), MaxValueValidator(Decimal("95.00"))],
    )
    ends_at = models.DateTimeField(null=True, blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["display_order", "-created_at"]

    def __str__(self) -> str:
        return self.title


class Lookbook(UUIDModel, TimeStampedModel):
    """Curated room scene with clickable plant hotspot pins and optional before/after image."""

    title = models.CharField(max_length=160)
    subtitle = models.CharField(max_length=255, blank=True)
    image_url = models.URLField()
    before_image_url = models.URLField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["display_order", "-created_at"]

    def __str__(self) -> str:
        return self.title


class LookbookPin(UUIDModel, TimeStampedModel):
    """Clickable product hotspot positioned by percentage coordinates on a Lookbook image."""

    lookbook = models.ForeignKey(
        Lookbook,
        on_delete=models.CASCADE,
        related_name="pins",
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="lookbook_pins",
    )
    x_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00")), MaxValueValidator(Decimal("100.00"))],
    )
    y_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00")), MaxValueValidator(Decimal("100.00"))],
    )
    label = models.CharField(max_length=120, blank=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self) -> str:
        return (
            f"{self.lookbook.title} -> {self.product.title} "
            f"({self.x_percent}%, {self.y_percent}%)"
        )
