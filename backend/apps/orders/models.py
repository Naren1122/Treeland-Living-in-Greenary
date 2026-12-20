import uuid
from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from apps.core.models import TimeStampedModel, UUIDModel


# creates the short human-readble receipt number like TRL-8F3A12C4 when new order is created
# instead of 36-UUID since it is much cleaner.
def _generate_order_number() -> str:
    return f"TRL-{uuid.uuid4().hex[:8].upper()}"


class Order(UUIDModel, TimeStampedModel):
    """Customer order with shipping snapshot, payment status, and server-computed totals."""

    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed (COD)"
        SHIPPED = "shipped", "Shipped"
        DELIVERED = "delivered", "Delivered"
        CANCELLED = "cancelled", "Cancelled"

    class PaymentMethod(models.TextChoices):
        COD = "cod", "Cash on Delivery"


    order_number = models.CharField(
        max_length=20,
        unique=True,
        default=_generate_order_number,
        db_index=True,
    )
    # connects the order to a logged-in customer
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        # if user deletes their account later user order becomes none.
        on_delete=models.SET_NULL,
        # allow guest user to place orders without logging in 
        null=True,
        blank=True,
        related_name="orders" #allows access to orders of a user  {user.orders.all()}" 
    )
    # saves the buyers email directly on the order
    email = models.EmailField(db_index=True)

    # Shipping address snapshot at time of checkout
    shipping_full_name = models.CharField(max_length=150)
    shipping_phone = models.CharField(max_length=30)
    shipping_street_line_1 = models.CharField(max_length=255)
    shipping_street_line_2 = models.CharField(max_length=255, blank=True)
    shipping_city = models.CharField(max_length=100)
    shipping_state = models.CharField(max_length=100)
    shipping_postal_code = models.CharField(max_length=20)
    shipping_country = models.CharField(max_length=100)

    payment_method = models.CharField(
        max_length=16,
        choices=PaymentMethod.choices,
        default=PaymentMethod.COD,
    )
    status = models.CharField(
        max_length=16,
        choices=Status.choices,
        default=Status.CONFIRMED,
        db_index=True,
    )

    coupon = models.ForeignKey(
        "promotions.Coupon",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )
    coupon_code = models.CharField(max_length=40, blank=True)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    total = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.order_number} ({self.status})"


# user ley lineko plant to receipt 
class OrderItem(UUIDModel, TimeStampedModel):
    """Immutable snapshot of a purchased variant at the time of checkout."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    # Original variant sanga link rakhchha; tara admin le pachhi plant delete gare pani
    # OrderItem delete hudaina
    variant = models.ForeignKey(
        "catalog.ProductVariant",
        on_delete=models.SET_NULL,
        null=True,
        related_name="order_items",
    )
    product_title = models.CharField(max_length=200)
    sku = models.CharField(max_length=64)
    pot_color = models.CharField(max_length=60)
    size = models.CharField(max_length=16)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    line_total = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.sku} x {self.quantity}"


# kun coupon kun order ma use garyo vanera record rakhna
class CouponUsage(UUIDModel, TimeStampedModel):
    """Tracks coupon redemptions per user to enforce 1-use-per-customer."""

# kun promo code use garyo herxa.
    coupon = models.ForeignKey(
        "promotions.Coupon",
        on_delete=models.CASCADE,
        related_name="usages",
    )
    # kun logged in user ley use garyo.
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE, #user ley afno account delete garyo vaney
        related_name="coupon_usages",
    )
    #kun order ma use vayo herxa.
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,# order delete garyo vaney.
        related_name="coupon_usages",
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["coupon", "user"],
                name="unique_coupon_usage_per_user",
            )
        ]

    def __str__(self):
        return f"{self.user.email} used {self.coupon.code}" 