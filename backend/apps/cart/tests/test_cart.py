import uuid
from datetime import timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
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
        price="40.00",
        stock_qty=5,
    )


@pytest.mark.django_db
def test_guest_cart_and_stock_limits(api_client, sample_variant):
    token = str(uuid.uuid4())
    headers = {"HTTP_X_CART_TOKEN": token}

    # Add 2 items -> 201
    res = api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 2},
        format="json",
        **headers,
    )
    assert res.status_code == 201
    assert res.json()["item_count"] == 2
    assert Decimal(str(res.json()["subtotal"])) == Decimal("80.00")
    item_id = res.json()["items"][0]["id"]

    # Exceeding stock_qty (2 + 4 > 5) -> 400
    over_res = api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 4},
        format="json",
        **headers,
    )
    assert over_res.status_code == 400

    # Update quantity -> 200
    patch_res = api_client.patch(
        reverse("cart-item-detail", kwargs={"pk": item_id}),
        {"quantity": 3},
        format="json",
        **headers,
    )
    assert patch_res.status_code == 200
    assert Decimal(str(patch_res.json()["subtotal"])) == Decimal("120.00")

    # Delete item -> 200
    del_res = api_client.delete(
        reverse("cart-item-detail", kwargs={"pk": item_id}),
        **headers,
    )
    assert del_res.status_code == 200
    assert del_res.json()["item_count"] == 0


@pytest.mark.django_db
def test_coupon_validation_and_apply(api_client, sample_variant):
    token = str(uuid.uuid4())
    headers = {"HTTP_X_CART_TOKEN": token}
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 1},
        format="json",
        **headers,
    )

    Coupon.objects.create(
        code="EXPIRED",
        discount_type=Coupon.DiscountType.PERCENT,
        discount_value="10.00",
        expires_at=timezone.now() - timedelta(days=1),
    )
    Coupon.objects.create(
        code="BIGSPEND",
        discount_type=Coupon.DiscountType.FIXED,
        discount_value="20.00",
        min_spend="100.00",
    )
    Coupon.objects.create(
        code="SAVE25",
        discount_type=Coupon.DiscountType.PERCENT,
        discount_value="25.00",
    )

    coupon_url = reverse("cart-coupon")
    expired_res = api_client.post(coupon_url, {"code": "EXPIRED"}, format="json", **headers)
    assert expired_res.status_code == 400
    big_res = api_client.post(coupon_url, {"code": "BIGSPEND"}, format="json", **headers)
    assert big_res.status_code == 400

    ok_res = api_client.post(coupon_url, {"code": "save25"}, format="json", **headers)
    assert ok_res.status_code == 200
    assert Decimal(str(ok_res.json()["discount"])) == Decimal("10.00")
    assert Decimal(str(ok_res.json()["total"])) == Decimal("30.00")

    rm_res = api_client.delete(coupon_url, **headers)
    assert rm_res.status_code == 200
    assert rm_res.json()["coupon_code"] is None


@pytest.mark.django_db
def test_login_cart_merge_caps_stock_and_wishlist(api_client, sample_variant):
    token = str(uuid.uuid4())
    headers = {"HTTP_X_CART_TOKEN": token}

    # Guest adds 4 items
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 4},
        format="json",
        **headers,
    )

    # Logged-in user already has 3 items (4 + 3 = 7 -> capped at stock_qty 5)
    user = User.objects.create_user(email="buyer@treeland.test", password="Password123!")
    api_client.force_authenticate(user=user)
    api_client.post(
        reverse("cart-item-create"),
        {"variant_id": str(sample_variant.id), "quantity": 3},
        format="json",
    )

    merge_res = api_client.post(reverse("cart-merge"), **headers)
    assert merge_res.status_code == 200
    assert merge_res.json()["item_count"] == 5

    # Wishlist toggle
    toggle_url = reverse("wishlist-toggle")
    res1 = api_client.post(
        toggle_url, {"product_id": str(sample_variant.product_id)}, format="json"
    )
    assert res1.status_code == 201
    assert res1.json()["wishlisted"] is True

    res2 = api_client.post(
        toggle_url, {"product_id": str(sample_variant.product_id)}, format="json"
    )
    assert res2.status_code == 200
    assert res2.json()["wishlisted"] is False
