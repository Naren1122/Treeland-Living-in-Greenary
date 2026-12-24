import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.accounts.models import Address

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.mark.django_db
def test_register_login_refresh_and_me(api_client):
    # 1. Register
    register_res = api_client.post(
        reverse("auth-register"),
        {
            "email": "plantlover@treeland.test",
            "password": "StrongPassword123!",
            "first_name": "Alex",
            "last_name": "Green",
        },
        format="json",
    )
    assert register_res.status_code == 201
    assert "password" not in register_res.json()

    # 2. Login
    login_res = api_client.post(
        reverse("auth-login"),
        {"email": "plantlover@treeland.test", "password": "StrongPassword123!"},
        format="json",
    )
    assert login_res.status_code == 200
    tokens = login_res.json()
    assert "access" in tokens
    assert "refresh" in tokens

    # 3. Refresh token
    refresh_res = api_client.post(
        reverse("auth-refresh"),
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert refresh_res.status_code == 200
    assert "access" in refresh_res.json()

    # 4. Protected /auth/me/ endpoint
    unauth_res = api_client.get(reverse("auth-me"))
    assert unauth_res.status_code == 401

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    me_res = api_client.get(reverse("auth-me"))
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "plantlover@treeland.test"


@pytest.mark.django_db
def test_address_crud_and_isolation(api_client):
    user_a = User.objects.create_user(email="a@treeland.test", password="Password123!")
    user_b = User.objects.create_user(email="b@treeland.test", password="Password123!")

    api_client.force_authenticate(user=user_a)

    # Create first default address
    res_1 = api_client.post(
        reverse("address-list"),
        {
            "full_name": "User A",
            "phone": "9800000000",
            "street_line_1": "123 Fern St",
            "city": "Kathmandu",
            "state": "Bagmati",
            "postal_code": "44600",
            "country": "Nepal",
            "is_default": True,
        },
        format="json",
    )
    assert res_1.status_code == 201
    addr_1_id = res_1.json()["id"]

    # Create second default address -> should unset first
    res_2 = api_client.post(
        reverse("address-list"),
        {
            "full_name": "User A Office",
            "phone": "9800000001",
            "street_line_1": "456 Moss Ave",
            "city": "Lalitpur",
            "state": "Bagmati",
            "postal_code": "44700",
            "country": "Nepal",
            "is_default": True,
        },
        format="json",
    )
    assert res_2.status_code == 201
    assert Address.objects.get(id=addr_1_id).is_default is False

    # User B cannot see User A's addresses
    api_client.force_authenticate(user=user_b)
    list_res = api_client.get(reverse("address-list"))
    assert list_res.status_code == 200
    assert list_res.json()["count"] == 0