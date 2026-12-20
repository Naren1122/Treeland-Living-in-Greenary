from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.core.models import TimeStampedModel, UUIDModel


class Category(UUIDModel, TimeStampedModel):
    """Hierarchical plant/pot category for mega-menu and filtering."""

    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, unique=True, db_index=True)
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="children",
    )
    image_url = models.URLField(blank=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["display_order", "name"]

    def __str__(self):
        return self.name


class Collection(UUIDModel, TimeStampedModel):
    """Curated collection or timed flash-sale group."""

    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, unique=True, db_index=True)
    description = models.TextField(max_length = 200,blank=False)
    banner_url = models.URLField(blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Product(UUIDModel, TimeStampedModel):
    """Master catalog product (plants, planters, care tools)."""

    class LightLevel(models.TextChoices):
        LOW = "low", "Low Light"
        MEDIUM = "medium", "Medium Light"
        BRIGHT = "bright", "Bright Indirect"

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, db_index=True)
    description = models.TextField(max_length = 200, blank = False)
    care_guide = models.TextField(blank=True)
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="products",
    )
    collections = models.ManyToManyField(Collection, blank=True, related_name="products")
    pet_friendly = models.BooleanField(default=False, db_index=True)
    light_level = models.CharField(
        max_length=16,
        choices=LightLevel.choices,
        default=LightLevel.MEDIUM,
        db_index=True,
    )
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class ProductVariant(UUIDModel, TimeStampedModel):
    """Purchasable SKU with pot color, size, price, and stock."""

    class Size(models.TextChoices):
        SMALL = "small", "Small"
        MEDIUM = "medium", "Medium"
        LARGE = "large", "Large"

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    sku = models.CharField(max_length=64, unique=True, db_index=True)
    pot_color = models.CharField(max_length=60)
    pot_color_hex = models.CharField(max_length=7, default="#1E3A2F")
    size = models.CharField(max_length=16, choices=Size.choices, default=Size.MEDIUM)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    compare_at_price = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    stock_qty = models.PositiveIntegerField(default=0)
    is_preorder = models.BooleanField(default=False)

    class Meta:
        ordering = ["price"]

    def __str__(self):
        return f"{self.product.title} ({self.pot_color} / {self.size})"


class ProductMedia(UUIDModel, TimeStampedModel):
    """Product or variant-specific image or 3D .glb model."""

    class MediaType(models.TextChoices):
        IMAGE = "image", "Image"
        MODEL_3D = "model_3d", "3D Model (.glb)"

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="media")
    variant = models.ForeignKey(
        ProductVariant,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="media",
    )
    media_type = models.CharField(
        max_length=16, choices=MediaType.choices, default=MediaType.IMAGE
    )
    url = models.URLField()
    alt_text = models.CharField(max_length=200, blank=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name_plural = "product media"
        ordering = ["display_order", "created_at"]

    def __str__(self):
        return f"{self.product.title} - {self.media_type}"


class Review(UUIDModel, TimeStampedModel):
    """Customer product review (1 review per user per product)."""

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comment = models.TextField(max_length=200)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "user"],
                name="unique_product_user_review",
            )
        ]

    def __str__(self):
        return f"{self.product.title} ({self.rating}/5)"