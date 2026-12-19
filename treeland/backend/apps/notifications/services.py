from decimal import Decimal

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.catalog.models import ProductVariant
from apps.promotions.models import Coupon

from .models import BackInStockAlert, NewsletterSubscriber

WELCOME_COUPON_CODE = "WELCOME10"


def subscribe_back_in_stock(
    *,
    variant_id,
    email: str,
    user=None,
) -> tuple[BackInStockAlert, bool]:  # this is return type annotation
    """Create (or reuse) a pending back-in-stock alert for an out-of-stock variant."""
    variant = ProductVariant.objects.filter(id=variant_id).first()
    if variant is None:
        raise ValidationError({"variant_id": "Product variant not found."})

    if variant.stock_qty > 0:
        raise ValidationError({"variant_id": "This variant is already in stock."})

    normalized_email = email.strip().lower()
    alert, created = BackInStockAlert.objects.get_or_create(
        variant=variant,
        email=normalized_email,
        is_notified=False,
        defaults={"user": user if (user and user.is_authenticated) else None},
    )
    return alert, created


def dispatch_back_in_stock_alerts(variant_id) -> int:
    """Notify all waiting subscribers when a variant is back in stock."""
    with transaction.atomic():
        variant = (
            ProductVariant.objects.select_related("product")
            .filter(id=variant_id)
            .first()
        )
        if variant is None or variant.stock_qty <= 0:
            return 0

        pending_alerts = list(
            BackInStockAlert.objects.select_for_update().filter(
                variant=variant,
                is_notified=False,
            )
        )
        if not pending_alerts:
            return 0

        subject = f"{variant.product.title} is back in stock at Treeland!"
        message = (
            f"Good news! {variant.product.title} "
            f"({variant.pot_color} / {variant.size}) is now back in stock."
        )
        from_email = getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@treeland.ie")
        recipient_list = [alert.email for alert in pending_alerts]

        send_mail(
            subject=subject,
            message=message,
            from_email=from_email,
            recipient_list=recipient_list,
            fail_silently=True,
        )

        now = timezone.now()
        for alert in pending_alerts:
            alert.is_notified = True
            alert.notified_at = now

        BackInStockAlert.objects.bulk_update(
            pending_alerts,
            ["is_notified", "notified_at", "updated_at"],
        )
        return len(pending_alerts)


def subscribe_newsletter(*, email: str) -> tuple[NewsletterSubscriber, bool]:
    """Subscribe an email to the newsletter and ensure the WELCOME10 coupon exists."""
    normalized_email = email.strip().lower()

    Coupon.objects.get_or_create(
        code=WELCOME_COUPON_CODE,
        defaults={
            "discount_type": Coupon.DiscountType.PERCENT,
            "discount_value": Decimal("10.00"),
            "is_active": True,
        },
    )

    subscriber, created = NewsletterSubscriber.objects.get_or_create(
        email=normalized_email,
        defaults={
            "welcome_coupon_code": WELCOME_COUPON_CODE,
            "is_active": True,
        },
    )
    if not created and not subscriber.is_active:
        subscriber.is_active = True
        subscriber.save(update_fields=["is_active", "updated_at"])

    return subscriber, created
