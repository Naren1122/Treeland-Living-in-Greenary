import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework.test import APIClient

from apps.catalog.models import Category, Product, ProductVariant

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def sample_catalog():
    cat = Category.objects.create(name="Indoor Plants", slug="indoor-plants")
    Category.objects.create(name="Low Light", slug="low-light", parent=cat)

    p1 = Product.objects.create(
        title="Monstera",
        slug="monstera",
        description="Tropical plant",
        category=cat,
        pet_friendly=False,
        light_level=Product.LightLevel.BRIGHT,
    )
    ProductVariant.objects.create(
        product=p1, sku="MON-1", pot_color="Terracotta", price="45.00", stock_qty=5
    )

    p2 = Product.objects.create(
        title="Calathea",
        slug="calathea",
        description="Safe for pets",
        category=cat,
        pet_friendly=True,
        light_level=Product.LightLevel.LOW,
    )
    ProductVariant.objects.create(
        product=p2, sku="CAL-1", pot_color="Sage", price="30.00", stock_qty=8
    )
    return p1, p2


@pytest.mark.django_db
def test_category_tree(api_client, sample_catalog):
    res = api_client.get(reverse("category-tree"))
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert data[0]["children"][0]["slug"] == "low-light"


@pytest.mark.django_db
def test_product_filtering_and_query_count(api_client, sample_catalog, django_assert_num_queries):
    # Filter by pet_friendly and max_price
    res = api_client.get(reverse("product-list"), {"pet_friendly": "true", "max_price": "35"})
    assert res.status_code == 200
    assert res.json()["count"] == 1
    assert res.json()["results"][0]["slug"] == "calathea"

    # Verify bounded queries (no N+1)
    with django_assert_num_queries(6):
        list_res = api_client.get(reverse("product-list"))
        assert list_res.status_code == 200


@pytest.mark.django_db
def test_review_permissions_and_uniqueness(api_client, sample_catalog):
    p1, _ = sample_catalog
    url = reverse("product-review-create", kwargs={"slug": p1.slug})
    payload = {"rating": 5, "comment": "Arrived healthy!"}

    # Unauthenticated blocked
    assert api_client.post(url, payload, format="json").status_code == 401

    # Authenticated allowed once
    user = User.objects.create_user(email="reviewer@treeland.test", password="Password123!")
    api_client.force_authenticate(user=user)
    create_res = api_client.post(url, payload, format="json")
    assert create_res.status_code == 201
    review_id = create_res.json()["id"]

    # Duplicate review rejected cleanly with 400
    assert api_client.post(url, payload, format="json").status_code == 400

    # Another user cannot edit or delete someone else's review
    detail_url = reverse("product-review-detail", kwargs={"slug": p1.slug, "pk": review_id})
    other_user = User.objects.create_user(email="other@treeland.test", password="Password123!")
    api_client.force_authenticate(user=other_user)
    assert api_client.patch(detail_url, {"comment": "Hacked"}, format="json").status_code == 403
    assert api_client.delete(detail_url).status_code == 403

    # Author can edit and delete their own review
    api_client.force_authenticate(user=user)
    edit_res = api_client.patch(
        detail_url, {"rating": 4, "comment": "Updated comment!"}, format="json"
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["rating"] == 4
    assert edit_res.json()["comment"] == "Updated comment!"
    assert api_client.delete(detail_url).status_code == 204


@pytest.mark.django_db
def test_admin_product_permissions(api_client, sample_catalog):
    p1, _ = sample_catalog
    list_url = reverse("admin-product-list")

    # Unauthenticated -> 401
    assert api_client.get(list_url).status_code == 401

    # Regular customer -> 403
    customer = User.objects.create_user(email="cust@treeland.test", password="Password123!")
    api_client.force_authenticate(user=customer)
    assert api_client.get(list_url).status_code == 403

    # Admin (is_staff=True) -> 200 & can create/toggle/delete
    admin_user = User.objects.create_user(
        email="admin@treeland.test", password="Password123!", is_staff=True
    )
    api_client.force_authenticate(user=admin_user)
    assert api_client.get(list_url).status_code == 200

    create_res = api_client.post(
        list_url,
        {
            "title": "Snake Plant",
            "slug": "snake-plant",
            "description": "Hardy indoor plant.",
            "category": str(p1.category_id),
            "sku": "SNK-1",
            "price": "29.00",
            "stock_qty": 12,
            "image": SimpleUploadedFile("snake.png", b"fake-png-bytes", content_type="image/png"),
        },
        format="multipart",
    )
    assert create_res.status_code == 201
    detail_url = reverse("admin-product-detail", kwargs={"slug": "snake-plant"})
    detail_res = api_client.get(detail_url)
    assert detail_res.status_code == 200
    assert "/media/products/snake-plant/" in detail_res.json()["media"][0]["url"]
    patch_res = api_client.patch(
        detail_url,
        {"title": "Snake Plant Updated", "price": "34.00", "is_active": False},
        format="json",
    )
    assert patch_res.status_code == 200
    updated_detail = api_client.get(detail_url).json()
    assert updated_detail["title"] == "Snake Plant Updated"
    assert updated_detail["variants"][0]["price"] == "34.00"
    assert api_client.delete(detail_url).status_code == 204