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