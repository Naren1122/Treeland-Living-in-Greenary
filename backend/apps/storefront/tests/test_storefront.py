from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APIClient

from apps.catalog.models import Category, Product, ProductMedia, ProductVariant
from apps.storefront.models import Banner, Lookbook, LookbookPin

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.mark.django_db
def test_storefront_home_payload_and_cache(api_client, django_assert_num_queries):
    cache.clear()

    category = Category.objects.create(name="Indoor Plants", slug="indoor-plants")
    product = Product.objects.create(
        title="Monstera Deliciosa",
        slug="monstera-deliciosa",
        description="Tropical split-leaf plant.",
        category=category,
    )
    ProductVariant.objects.create(
        product=product,
        sku="MON-SM-TER",
        pot_color="Terracotta",
        size="small",
        price=Decimal("39.99"),
        stock_qty=5,
    )
    ProductMedia.objects.create(
        product=product,
        media_type=ProductMedia.MediaType.IMAGE,
        url="https://example.com/monstera.jpg",
    )

    Banner.objects.create(
        title="Spring Sale",
        image_url="https://example.com/banner-active.jpg",
        discount_percent=Decimal("15.00"),
        is_active=True,
    )
    Banner.objects.create(
        title="Old Sale",
        image_url="https://example.com/banner-inactive.jpg",
        is_active=False,
    )

    lookbook = Lookbook.objects.create(
        title="Living Room Jungle",
        image_url="https://example.com/room.jpg",
        is_active=True,
    )
    LookbookPin.objects.create(
        lookbook=lookbook,
        product=product,
        x_percent=Decimal("35.00"),
        y_percent=Decimal("60.00"),
        label="Corner Spot",
    )
    Lookbook.objects.create(
        title="Hidden Lookbook",
        image_url="https://example.com/hidden.jpg",
        is_active=False,
    )

    url = reverse("storefront-home")
    res = api_client.get(url)
    assert res.status_code == 200
    data = res.json()

    assert len(data["banners"]) == 1
    assert data["banners"][0]["title"] == "Spring Sale"
    assert data["banners"][0]["discount_percent"] == "15.00"

    assert len(data["lookbooks"]) == 1
    assert len(data["lookbooks"][0]["pins"]) == 1
    pin = data["lookbooks"][0]["pins"][0]
    assert pin["product_title"] == "Monstera Deliciosa"
    assert pin["product_price"] == "39.99"
    assert pin["product_image"] == "https://example.com/monstera.jpg"

    # Second request should be served from cache with 0 DB queries
    with django_assert_num_queries(0):
        cached_res = api_client.get(url)
        assert cached_res.status_code == 200


@pytest.mark.django_db
def test_currency_rates_endpoint(api_client):
    cache.clear()
    url = reverse("currency-rates")
    res = api_client.get(url)
    assert res.status_code == 200
    data = res.json()
    assert data["base"] == "USD"
    assert data["rates"] == {"USD": "1.000000"}


@pytest.mark.django_db
def test_admin_storefront_cms_permissions_and_crud(api_client):
    cache.clear()
    banner_list_url = reverse("admin-banner-list")

    # Unauthenticated -> 401
    assert api_client.get(banner_list_url).status_code == 401

    # Regular customer -> 403
    customer = User.objects.create_user(email="cust2@treeland.test", password="Password123!")
    api_client.force_authenticate(user=customer)
    assert api_client.get(banner_list_url).status_code == 403

    # Staff admin -> 200 & can create Banner, Lookbook, and Pin
    admin_user = User.objects.create_user(
        email="staff@treeland.test", password="Password123!", is_staff=True
    )
    api_client.force_authenticate(user=admin_user)

    banner_res = api_client.post(
        banner_list_url,
        {
            "title": "Flash Sale",
            "subtitle": "20% off today",
            "image_url": "https://example.com/flash.jpg",
            "cta_text": "Shop Sale",
            "cta_link": "/collections/all",
            "discount_percent": "20.00",
            "is_active": True,
        },
        format="json",
    )
    assert banner_res.status_code == 201

    category = Category.objects.create(name="Ferns", slug="ferns")
    product = Product.objects.create(
        title="Boston Fern",
        slug="boston-fern",
        description="Lush indoor fern.",
        category=category,
    )

    lookbook_res = api_client.post(
        reverse("admin-lookbook-list"),
        {
            "title": "Bright Studio",
            "image_url": "https://example.com/studio.jpg",
            "before_image_url": "https://example.com/studio-before.jpg",
            "is_active": True,
        },
        format="json",
    )
    assert lookbook_res.status_code == 201
    lookbook_id = lookbook_res.json()["id"]

    pin_res = api_client.post(
        reverse("admin-lookbook-pin-list"),
        {
            "lookbook": lookbook_id,
            "product": str(product.id),
            "x_percent": "42.50",
            "y_percent": "58.00",
            "label": "Window Shelf",
        },
        format="json",
    )
    assert pin_res.status_code == 201

    # Public storefront home reflects newly created banner, lookbook, and pin
    home_res = api_client.get(reverse("storefront-home"))
    assert home_res.status_code == 200
    assert len(home_res.json()["banners"]) == 1
    assert len(home_res.json()["lookbooks"]) == 1
    assert len(home_res.json()["lookbooks"][0]["pins"]) == 1


@pytest.mark.django_db
def test_banner_rejects_past_end_date_and_deletes_expired_banner(api_client):
    from datetime import timedelta

    from django.utils import timezone

    cache.clear()
    admin_user = User.objects.create_user(
        email="staff2@treeland.test", password="Password123!", is_staff=True
    )
    api_client.force_authenticate(user=admin_user)

    past_res = api_client.post(
        reverse("admin-banner-list"),
        {
            "title": "Expired",
            "image_url": "https://example.com/old.jpg",
            "ends_at": (timezone.now() - timedelta(hours=1)).isoformat(),
            "is_active": True,
        },
        format="json",
    )
    assert past_res.status_code == 400

    # Directly create an expired banner in DB and verify homepage purges & deletes it
    Banner.objects.create(
        title="Just Ended",
        image_url="https://example.com/ended.jpg",
        ends_at=timezone.now() - timedelta(minutes=1),
        is_active=True,
    )
    home_res = api_client.get(reverse("storefront-home"))
    assert home_res.status_code == 200
    assert len(home_res.json()["banners"]) == 0
    assert Banner.objects.count() == 0


@pytest.mark.django_db
def test_active_banner_automatically_discounts_matching_category_price():
    from apps.storefront.services import get_effective_variant_price

    cat1 = Category.objects.create(name="Indoor", slug="indoor")
    cat2 = Category.objects.create(name="Outdoor", slug="outdoor")
    p1 = Product.objects.create(title="P1", slug="p1", description="A", category=cat1)
    p2 = Product.objects.create(title="P2", slug="p2", description="B", category=cat2)
    v1 = ProductVariant.objects.create(
        product=p1, sku="V1", pot_color="Clay", size="small", price=Decimal("100.00"), stock_qty=5
    )
    v2 = ProductVariant.objects.create(
        product=p2, sku="V2", pot_color="Clay", size="small", price=Decimal("100.00"), stock_qty=5
    )

    Banner.objects.create(
        title="Indoor Sale",
        image_url="https://example.com/sale.jpg",
        category=cat1,
        discount_percent=Decimal("20.00"),
        is_active=True,
    )

    assert get_effective_variant_price(v1) == Decimal("80.00")
    assert get_effective_variant_price(v2) == Decimal("100.00")
