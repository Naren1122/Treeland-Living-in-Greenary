from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.core import mail
from django.urls import reverse
from rest_framework.test import APIClient

from apps.catalog.models import Category, Product, ProductVariant
from apps.notifications.models import BackInStockAlert, NewsletterSubscriber
from apps.notifications.tasks import trigger_back_in_stock_notifications
from apps.promotions.models import Coupon


@pytest.fixture
def api_client():
    return APIClient()


@pytest.mark.django_db
def test_back_in_stock_subscribe_and_restock_dispatch(api_client, settings):
    settings.CELERY_BROKER_URL = None

    category = Category.objects.create(name="Pots", slug="pots")
    product = Product.objects.create(
        title="Fiddle Leaf Fig",
        slug="fiddle-leaf-fig",
        description="Tall indoor tree.",
        category=category,
    )
    out_of_stock_variant = ProductVariant.objects.create(
        product=product,
        sku="FLF-MD-CRM",
        pot_color="Cream",
        size="medium",
        price=Decimal("55.00"),
        stock_qty=0,
    )
    in_stock_variant = ProductVariant.objects.create(
        product=product,
        sku="FLF-SM-BLK",
        pot_color="Black",
        size="small",
        price=Decimal("35.00"),
        stock_qty=4,
    )

    url = reverse("back-in-stock-subscribe")

    # Cannot subscribe for an in-stock variant
    bad_res = api_client.post(
        url,
        {"variant_id": str(in_stock_variant.id), "email": "Sita@Example.com"},
        format="json",
    )
    assert bad_res.status_code == 400

    # Subscribe for out-of-stock variant -> 201
    res = api_client.post(
        url,
        {"variant_id": str(out_of_stock_variant.id), "email": "Sita@Example.com"},
        format="json",
    )
    assert res.status_code == 201
    assert res.json()["email"] == "sita@example.com"
    assert res.json()["is_notified"] is False

    # Repeat subscribe -> 200 (idempotent)
    repeat_res = api_client.post(
        url,
        {"variant_id": str(out_of_stock_variant.id), "email": "sita@example.com"},
        format="json",
    )
    assert repeat_res.status_code == 200
    assert BackInStockAlert.objects.count() == 1

    # Restock variant from 0 -> 5 and trigger notification
    out_of_stock_variant.stock_qty = 5
    out_of_stock_variant.save(update_fields=["stock_qty"])

    notified_count = trigger_back_in_stock_notifications(out_of_stock_variant.id)
    assert notified_count == 1
    assert len(mail.outbox) == 1
    assert mail.outbox[0].to == ["sita@example.com"]

    alert = BackInStockAlert.objects.get()
    assert alert.is_notified is True
    assert alert.notified_at is not None

    # Re-triggering sends no duplicate email
    assert trigger_back_in_stock_notifications(out_of_stock_variant.id) == 0
    assert len(mail.outbox) == 1


@pytest.mark.django_db
def test_newsletter_subscribe_returns_welcome10(api_client):
    url = reverse("newsletter-subscribe")

    res = api_client.post(url, {"email": "Ram@Example.com"}, format="json")
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "ram@example.com"
    assert data["coupon_code"] == "WELCOME10"
    assert Coupon.objects.filter(code="WELCOME10", is_active=True).exists()

    # Repeat signup -> 200 without duplicating subscriber
    repeat_res = api_client.post(url, {"email": "ram@example.com"}, format="json")
    assert repeat_res.status_code == 200
    assert NewsletterSubscriber.objects.count() == 1


@pytest.mark.django_db
def test_my_restock_alerts_and_mark_read(api_client, settings):
    settings.CELERY_BROKER_URL = None
    User = get_user_model()
    my_alerts_url = reverse("my-restock-alerts")

    # Unauthenticated -> 401
    assert api_client.get(my_alerts_url).status_code == 401

    user = User.objects.create_user(email="buyer@treeland.test", password="Password123!")
    cat = Category.objects.create(name="Succulents", slug="succulents")
    product = Product.objects.create(
        title="Aloe Vera", slug="aloe-vera", description="Easy care", category=cat
    )
    variant = ProductVariant.objects.create(
        product=product,
        sku="ALOE-1",
        pot_color="Sand",
        size="small",
        price=Decimal("18.00"),
        stock_qty=0,
    )

    api_client.force_authenticate(user=user)
    api_client.post(
        reverse("back-in-stock-subscribe"),
        {"variant_id": str(variant.id), "email": "buyer@treeland.test"},
        format="json",
    )

    # Not restocked yet -> empty
    assert api_client.get(my_alerts_url).json() == []

    # Restock -> appears in my-alerts
    variant.stock_qty = 5
    variant.save(update_fields=["stock_qty"])
    trigger_back_in_stock_notifications(variant.id)

    alerts = api_client.get(my_alerts_url).json()
    assert len(alerts) == 1
    assert alerts[0]["product_title"] == "Aloe Vera"

    # Mark read -> disappears from unread my-alerts
    read_res = api_client.post(reverse("mark-restock-alert-read", kwargs={"pk": alerts[0]["id"]}))
    assert read_res.status_code == 204
    assert api_client.get(my_alerts_url).json() == []
