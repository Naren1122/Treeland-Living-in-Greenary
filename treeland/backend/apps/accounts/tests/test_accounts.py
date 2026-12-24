import re
from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.core import mail
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Address, PasswordResetOTP, PendingRegistration

User = get_user_model()


def _extract_otp(body: str) -> str:
    match = re.search(r"\b(\d{6})\b", body)
    assert match is not None, f"No 6-digit OTP found in email body: {body}"
    return match.group(1)


@pytest.fixture
def api_client():
    return APIClient()


@pytest.mark.django_db
def test_register_verify_login_refresh_and_me(api_client):
    # 1. Initiate registration -> User must NOT be created yet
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
    assert register_res.status_code == 202
    assert not User.objects.filter(email="plantlover@treeland.test").exists()
    assert PendingRegistration.objects.filter(email="plantlover@treeland.test").exists()
    assert len(mail.outbox) == 1
    otp = _extract_otp(mail.outbox[0].body)

    # 2. Wrong OTP fails and does not create user
    bad_verify = api_client.post(
        reverse("auth-register-verify"),
        {"email": "plantlover@treeland.test", "code": "000000" if otp != "000000" else "111111"},
        format="json",
    )
    assert bad_verify.status_code == 400
    assert not User.objects.filter(email="plantlover@treeland.test").exists()

    # 3. Verify with correct OTP -> creates User and returns JWT tokens
    verify_res = api_client.post(
        reverse("auth-register-verify"),
        {"email": "plantlover@treeland.test", "code": otp},
        format="json",
    )
    assert verify_res.status_code == 201
    assert User.objects.filter(email="plantlover@treeland.test").exists()
    assert not PendingRegistration.objects.filter(email="plantlover@treeland.test").exists()
    verify_data = verify_res.json()
    assert "access" in verify_data
    assert "refresh" in verify_data
    assert verify_data["user"]["email"] == "plantlover@treeland.test"
    assert "password" not in verify_data["user"]

    # 4. Login with the verified user's password works
    login_res = api_client.post(
        reverse("auth-login"),
        {"email": "plantlover@treeland.test", "password": "StrongPassword123!"},
        format="json",
    )
    assert login_res.status_code == 200
    tokens = login_res.json()
    assert "access" in tokens
    assert "refresh" in tokens

    # 5. Refresh token
    refresh_res = api_client.post(
        reverse("auth-refresh"),
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert refresh_res.status_code == 200
    assert "access" in refresh_res.json()

    # 6. Protected /auth/me/ endpoint
    unauth_res = api_client.get(reverse("auth-me"))
    assert unauth_res.status_code == 401

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    me_res = api_client.get(reverse("auth-me"))
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "plantlover@treeland.test"


@pytest.mark.django_db
def test_register_resend_and_expired_otp(api_client):
    register_res = api_client.post(
        reverse("auth-register"),
        {
            "email": "resend@treeland.test",
            "password": "StrongPassword123!",
            "first_name": "Sam",
            "last_name": "Leaf",
        },
        format="json",
    )
    assert register_res.status_code == 202
    first_otp = _extract_otp(mail.outbox[-1].body)

    # Expire the pending registration
    PendingRegistration.objects.filter(email="resend@treeland.test").update(
        expires_at=timezone.now() - timedelta(minutes=1)
    )
    expired_res = api_client.post(
        reverse("auth-register-verify"),
        {"email": "resend@treeland.test", "code": first_otp},
        format="json",
    )
    assert expired_res.status_code == 400
    assert not User.objects.filter(email="resend@treeland.test").exists()

    # Resend generates a new valid OTP
    resend_res = api_client.post(
        reverse("auth-register-resend"),
        {"email": "resend@treeland.test"},
        format="json",
    )
    assert resend_res.status_code == 200
    second_otp = _extract_otp(mail.outbox[-1].body)

    verify_res = api_client.post(
        reverse("auth-register-verify"),
        {"email": "resend@treeland.test", "code": second_otp},
        format="json",
    )
    assert verify_res.status_code == 201
    assert User.objects.filter(email="resend@treeland.test").exists()


@pytest.mark.django_db
def test_register_existing_email_rejected(api_client):
    User.objects.create_user(email="taken@treeland.test", password="Password123!")
    res = api_client.post(
        reverse("auth-register"),
        {"email": "taken@treeland.test", "password": "NewPassword123!"},
        format="json",
    )
    assert res.status_code == 400
    assert len(mail.outbox) == 0


@pytest.mark.django_db
def test_forgot_password_flow(api_client):
    user = User.objects.create_user(email="resetme@treeland.test", password="OldPassword123!")

    # Unknown email still returns 200 (no enumeration) and sends no email
    unknown_res = api_client.post(
        reverse("auth-password-reset-request"),
        {"email": "unknown@treeland.test"},
        format="json",
    )
    assert unknown_res.status_code == 200
    assert len(mail.outbox) == 0

    # Existing email sends OTP
    req_res = api_client.post(
        reverse("auth-password-reset-request"),
        {"email": "resetme@treeland.test"},
        format="json",
    )
    assert req_res.status_code == 200
    assert len(mail.outbox) == 1
    otp = _extract_otp(mail.outbox[0].body)

    # Wrong OTP fails
    bad_confirm = api_client.post(
        reverse("auth-password-reset-confirm"),
        {
            "email": "resetme@treeland.test",
            "code": "000000" if otp != "000000" else "111111",
            "new_password": "NewStrongPassword456!",
        },
        format="json",
    )
    assert bad_confirm.status_code == 400

    # Valid OTP resets password
    confirm_res = api_client.post(
        reverse("auth-password-reset-confirm"),
        {
            "email": "resetme@treeland.test",
            "code": otp,
            "new_password": "NewStrongPassword456!",
        },
        format="json",
    )
    assert confirm_res.status_code == 200
    assert PasswordResetOTP.objects.filter(user=user, is_used=True).exists()

    # Reusing same OTP fails
    reuse_res = api_client.post(
        reverse("auth-password-reset-confirm"),
        {
            "email": "resetme@treeland.test",
            "code": otp,
            "new_password": "AnotherPassword789!",
        },
        format="json",
    )
    assert reuse_res.status_code == 400

    # Old password fails, new password succeeds
    old_login = api_client.post(
        reverse("auth-login"),
        {"email": "resetme@treeland.test", "password": "OldPassword123!"},
        format="json",
    )
    assert old_login.status_code == 401

    new_login = api_client.post(
        reverse("auth-login"),
        {"email": "resetme@treeland.test", "password": "NewStrongPassword456!"},
        format="json",
    )
    assert new_login.status_code == 200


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
