import pytest
from django.contrib.auth import get_user_model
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