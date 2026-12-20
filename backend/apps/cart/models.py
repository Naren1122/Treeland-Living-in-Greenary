from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q

from apps.core.models import TimeStampedModel, UUIDModel


class Cart(UUIDModel, TimeStampedModel):
    """Shopping cart owned by either an authenticated user or a guest session_token."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="cart",
    )
    session_token = models.UUIDField(null=True, blank=True, unique=True, db_index=True)
    coupon = models.ForeignKey(
        "promotions.Coupon",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="carts",
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                          # user is not null AND session_token is not null
# Cart.objects.filter(user__isnull=False, session_token__isnull=False)

                condition=Q(user__isnull=False) | Q(session_token__isnull=False),
                name="cart_requires_user_or_session_token",
            )
        ]

    def __str__(self):
        owner = self.user.email if self.user else f"guest:{self.session_token}"
        return f"Cart({owner})"


class CartItem(UUIDModel, TimeStampedModel):
    """Line item linking a Cart to a specific ProductVariant and quantity."""

    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    variant = models.ForeignKey(
        "catalog.ProductVariant",
        on_delete=models.CASCADE,
        related_name="cart_items",
    )
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["cart", "variant"],
                name="unique_cart_variant",
            )
        ]

    def __str__(self):
        return f"{self.variant.sku} x {self.quantity}"


class WishlistItem(UUIDModel, TimeStampedModel):
    """Saved favorite plant for an authenticated customer."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="wishlist_items",
    )
    product = models.ForeignKey(
        "catalog.Product",
        on_delete=models.CASCADE,
        related_name="wishlisted_by",
    )

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "product"],
                name="unique_user_wishlist_product",
            )
        ]

    def __str__(self):
        return f"{self.user.email} -> {self.product.title}"