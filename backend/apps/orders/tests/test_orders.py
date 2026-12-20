from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.catalog.models import Category, Product, ProductVariant
from apps.promotions.models import Coupon

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def sample_variant():
    cat = Category.objects.create(name="Indoor", slug="indoor")
    product = Product.objects.create(
        title="Monstera",
        slug="monstera",
        description="Tropical plant",
        category=cat,
    )
    return ProductVariant.objects.create(
        product=product,
        sku="MON-1",
        pot_color="Terracotta",
        price="50.00",
        stock_qty=3,
    )


def _shipping_payload(email="buyer@treeland.test"):
    return {
        "email": email,
        "shipping_full_name": "Naren Maharjan",
        "shipping_phone": "9800000000",
        "shipping_street_line_1": "Thamel Marg",
        "shipping_street_line_2": "",
        "shipping_city": "Kathmandu",
        "shipping_state": "Bagmati",
        "shipping_postal_code": "44600",
        "shipping_country": "Nepal",
    }


@pytest.mark.django_db
def test_cod_checkout_deducts_stock_and_enforces_single_coupon_use(api_client, sample_variant):
    from apps.notifications.models import NewsletterSubscriber

    user = User.objects.create_user(email="buyer@treeland.test", password="Password123!")
    NewsletterSubscriber.objects.create(email="buyer@treeland.test")
    Coupon.objects.create(
        code="WELCOME10",
        discount_type=Coupon.DiscountType.PERCENT,
        discount_value="10.00",
    )

    api_client.force_authenticate(user=user)
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 2},
        format="json",
    )
    api_client.post(reverse("cart-coupon"), {"code": "WELCOME10"}, format="json")

    checkout_res = api_client.post(reverse("checkout"), _shipping_payload(), format="json")
    assert checkout_res.status_code == 201
    data = checkout_res.json()
    assert data["status"] == "confirmed"
    assert data["payment_method"] == "cod"
    assert Decimal(str(data["subtotal"])) == Decimal("100.00")
    assert Decimal(str(data["discount"])) == Decimal("10.00")
    assert Decimal(str(data["total"])) == Decimal("90.00")

    sample_variant.refresh_from_db()
    assert sample_variant.stock_qty == 1

    # Second checkout with same coupon by same user -> 400
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 1},
        format="json",
    )
    api_client.post(reverse("cart-coupon"), {"code": "WELCOME10"}, format="json")
    second_res = api_client.post(reverse("checkout"), _shipping_payload(), format="json")
    assert second_res.status_code == 400


@pytest.mark.django_db
def test_order_history_isolation(api_client, sample_variant):
    user1 = User.objects.create_user(email="u1@treeland.test", password="Password123!")
    user2 = User.objects.create_user(email="u2@treeland.test", password="Password123!")

    api_client.force_authenticate(user=user1)
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 1},
        format="json",
    )
    api_client.post(reverse("checkout"), _shipping_payload(user1.email), format="json")

    list_res = api_client.get(reverse("order-list"))
    assert list_res.status_code == 200
    assert list_res.json()["count"] == 1

    api_client.force_authenticate(user=user2)
    other_res = api_client.get(reverse("order-list"))
    assert other_res.status_code == 200
    assert other_res.json()["count"] == 0

    # user2 cannot delete user1's order
    order_id = list_res.json()["results"][0]["id"]
    detail_url = reverse("order-detail", kwargs={"pk": order_id})
    assert api_client.delete(detail_url).status_code == 404

    # user1 cannot delete or clear an active (confirmed/shipped) order
    api_client.force_authenticate(user=user1)
    assert api_client.delete(detail_url).status_code == 400
    assert api_client.delete(reverse("order-clear")).status_code == 204
    assert api_client.get(reverse("order-list")).json()["count"] == 1

    # Once cancelled (or delivered), user1 can delete single order and clear all
    assert api_client.post(reverse("order-cancel", kwargs={"pk": order_id})).status_code == 200
    assert api_client.delete(detail_url).status_code == 204
    assert api_client.get(reverse("order-list")).json()["count"] == 0

    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 1},
        format="json",
    )
    order2_id = api_client.post(
        reverse("checkout"), _shipping_payload(user1.email), format="json"
    ).json()["id"]
    assert api_client.post(reverse("order-cancel", kwargs={"pk": order2_id})).status_code == 200
    assert api_client.delete(reverse("order-clear")).status_code == 204
    assert api_client.get(reverse("order-list")).json()["count"] == 0


@pytest.mark.django_db
def test_customer_cancel_restores_stock_and_admin_delivers(api_client, sample_variant):
    customer = User.objects.create_user(email="c@treeland.test", password="Password123!")
    admin_user = User.objects.create_user(
        email="admin@treeland.test", password="Password123!", is_staff=True
    )
    Coupon.objects.create(
        code="SAVE10",
        discount_type=Coupon.DiscountType.PERCENT,
        discount_value="10.00",
    )

    api_client.force_authenticate(user=customer)
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 2},
        format="json",
    )
    api_client.post(reverse("cart-coupon"), {"code": "SAVE10"}, format="json")
    order_res = api_client.post(
        reverse("checkout"), _shipping_payload(customer.email), format="json"
    )
    assert order_res.status_code == 201
    order_id = order_res.json()["id"]

    sample_variant.refresh_from_db()
    assert sample_variant.stock_qty == 1

    # Customer cancels confirmed order -> stock & coupon restored
    cancel_res = api_client.post(reverse("order-cancel", kwargs={"pk": order_id}))
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"
    sample_variant.refresh_from_db()
    assert sample_variant.stock_qty == 3

    # Customer can reuse coupon after cancelling
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 1},
        format="json",
    )
    api_client.post(reverse("cart-coupon"), {"code": "SAVE10"}, format="json")
    order2_id = api_client.post(
        reverse("checkout"), _shipping_payload(customer.email), format="json"
    ).json()["id"]

    # Non-admin cannot access admin orders
    admin_detail = reverse("admin-order-detail", kwargs={"pk": order2_id})
    assert api_client.patch(admin_detail, {"status": "delivered"}, format="json").status_code == 403

    # Admin ships and delivers order2; customer can no longer cancel after shipping
    api_client.force_authenticate(user=admin_user)
    ship_res = api_client.patch(admin_detail, {"status": "shipped"}, format="json")
    assert ship_res.status_code == 200
    assert ship_res.json()["status"] == "shipped"

    api_client.force_authenticate(user=customer)
    assert api_client.post(reverse("order-cancel", kwargs={"pk": order2_id})).status_code == 400

    api_client.force_authenticate(user=admin_user)
    deliver_res = api_client.patch(admin_detail, {"status": "delivered"}, format="json")
    assert deliver_res.status_code == 200
    assert deliver_res.json()["status"] == "delivered"


@pytest.mark.django_db
def test_buy_now_checkout_does_not_clear_cart(api_client, sample_variant):
    user = User.objects.create_user(email="buynow@treeland.test", password="Password123!")
    api_client.force_authenticate(user=user)

    # Put 1 unit in regular cart
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 1},
        format="json",
    )

    # Buy Now 1 unit directly without touching cart
    payload = _shipping_payload(user.email)
    payload["variant_id"] = str(sample_variant.id)
    payload["quantity"] = 1
    res = api_client.post(reverse("checkout"), payload, format="json")
    assert res.status_code == 201
    assert len(res.json()["items"]) == 1
    assert res.json()["items"][0]["quantity"] == 1

    sample_variant.refresh_from_db()
    assert sample_variant.stock_qty == 2

    # Regular cart still has its 1 item untouched
    cart_res = api_client.get(reverse("cart-detail"))
    assert cart_res.status_code == 200
    assert len(cart_res.json()["items"]) == 1


@pytest.mark.django_db
def test_guest_checkout_rejected(api_client, sample_variant):
    payload = _shipping_payload("guest@treeland.test")
    payload["variant_id"] = str(sample_variant.id)
    payload["quantity"] = 1
    res = api_client.post(reverse("checkout"), payload, format="json")
    assert res.status_code == 401
