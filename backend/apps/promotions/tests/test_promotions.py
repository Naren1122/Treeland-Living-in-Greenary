import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.mark.django_db
def test_admin_coupon_permissions(api_client):
    list_url = reverse("admin-coupon-list")

    # Unauthenticated -> 401
    assert api_client.get(list_url).status_code == 401

    # Regular customer -> 403
    customer = User.objects.create_user(email="cust@treeland.test", password="Password123!")
    api_client.force_authenticate(user=customer)
    assert api_client.get(list_url).status_code == 403

    # Admin (is_staff=True) -> 200 & can create, toggle, delete
    admin_user = User.objects.create_user(
        email="admin@treeland.test", password="Password123!", is_staff=True
    )
    api_client.force_authenticate(user=admin_user)
    assert api_client.get(list_url).status_code == 200

    create_res = api_client.post(
        list_url,
        {
            "code": "spring20",
            "discount_type": "percent",
            "discount_value": "20.00",
            "min_spend": "30.00",
            "is_active": True,
        },
        format="json",
    )
    assert create_res.status_code == 201
    assert create_res.json()["code"] == "SPRING20"

    coupon_id = create_res.json()["id"]
    detail_url = reverse("admin-coupon-detail", kwargs={"pk": coupon_id})
    assert api_client.patch(detail_url, {"is_active": False}, format="json").status_code == 200
    assert api_client.delete(detail_url).status_code == 204


@pytest.mark.django_db
def test_category_specific_coupon_only_discounts_target_category():
    from decimal import Decimal

    from rest_framework.exceptions import ValidationError

    from apps.catalog.models import Category, Product, ProductVariant
    from apps.promotions.models import Coupon
    from apps.promotions.services import validate_and_calculate_discount

    cat1 = Category.objects.create(name="Indoor Plants", slug="indoor-plants")
    cat2 = Category.objects.create(name="Ferns", slug="ferns")
    p1 = Product.objects.create(title="Monstera", slug="monstera", description="A", category=cat1)
    p2 = Product.objects.create(title="Fern", slug="fern", description="B", category=cat2)
    v1 = ProductVariant.objects.create(
        product=p1, sku="M1", pot_color="Clay", size="small", price=Decimal("50.00"), stock_qty=5
    )
    v2 = ProductVariant.objects.create(
        product=p2, sku="F1", pot_color="Clay", size="small", price=Decimal("100.00"), stock_qty=5
    )

    Coupon.objects.create(
        code="INDOOR20",
        discount_type=Coupon.DiscountType.PERCENT,
        discount_value=Decimal("20.00"),
        category=cat1,
        is_active=True,
    )

    # Fails if only cat2 item is in the cart
    with pytest.raises(ValidationError):
        validate_and_calculate_discount("INDOOR20", Decimal("100.00"), items=[(v2, 1)])

    # Only discounts cat1 (20% of $50 = $10), NOT cat2 ($100)
    _, discount = validate_and_calculate_discount(
        "INDOOR20", Decimal("150.00"), items=[(v1, 1), (v2, 1)]
    )
    assert discount == Decimal("10.00")


@pytest.mark.django_db
def test_welcome10_requires_newsletter_subscription():
    from decimal import Decimal

    from rest_framework.exceptions import ValidationError

    from apps.notifications.services import subscribe_newsletter
    from apps.promotions.services import validate_and_calculate_discount

    subscribe_newsletter(email="vip@treeland.test")

    # Unsubscribed user cannot claim WELCOME10
    with pytest.raises(ValidationError):
        validate_and_calculate_discount(
            "WELCOME10", Decimal("100.00"), user_email="random@treeland.test"
        )

    # Subscribed user gets 10% off
    _, discount = validate_and_calculate_discount(
        "WELCOME10", Decimal("100.00"), user_email="vip@treeland.test"
    )
    assert discount == Decimal("10.00")