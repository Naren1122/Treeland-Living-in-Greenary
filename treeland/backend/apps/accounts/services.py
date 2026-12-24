import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac
from rest_framework.exceptions import ValidationError

from .models import PasswordResetOTP, PendingRegistration

User = get_user_model()

OTP_EXPIRY_MINUTES = 10
MAX_OTP_ATTEMPTS = 5


def normalize_email(email: str) -> str:
    return email.strip().lower()


def generate_otp_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def hash_otp(*, purpose: str, email: str, code: str) -> str:
    key_salt = f"apps.accounts.otp.{purpose}.{normalize_email(email)}"
    return salted_hmac(key_salt, code, secret=settings.SECRET_KEY).hexdigest()


def verify_otp_hash(*, purpose: str, email: str, code: str, expected_hash: str) -> bool:
    computed = hash_otp(purpose=purpose, email=email, code=code)
    return constant_time_compare(computed, expected_hash)


def _send_otp_email(*, to_email: str, subject: str, message: str) -> None:
    from_email = getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@treeland.ie")
    send_mail(
        subject=subject,
        message=message,
        from_email=from_email,
        recipient_list=[to_email],
        fail_silently=False,
    )


def create_pending_registration(
    *,
    email: str,
    password: str,
    first_name: str = "",
    last_name: str = "",
) -> PendingRegistration:
    normalized = normalize_email(email)
    if User.objects.filter(email__iexact=normalized).exists():
        raise ValidationError({"email": "A user with this email already exists."})

    code = generate_otp_code()
    expires_at = timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES)

    pending, _ = PendingRegistration.objects.update_or_create(
        email=normalized,
        defaults={
            "first_name": first_name.strip(),
            "last_name": last_name.strip(),
            "password_hash": make_password(password),
            "code_hash": hash_otp(purpose="register", email=normalized, code=code),
            "expires_at": expires_at,
            "attempts": 0,
        },
    )

    _send_otp_email(
        to_email=normalized,
        subject="Verify your Treeland email address",
        message=(
            f"Welcome to Treeland!\n\n"
            f"Your verification code is: {code}\n\n"
            f"This code will expire in {OTP_EXPIRY_MINUTES} minutes. "
            f"If you did not request this, you can safely ignore this email."
        ),
    )
    return pending


def resend_registration_otp(*, email: str) -> PendingRegistration:
    normalized = normalize_email(email)
    pending = PendingRegistration.objects.filter(email=normalized).first()
    if pending is None:
        raise ValidationError(
            {"email": "No pending registration found for this email. Please register again."}
        )

    code = generate_otp_code()
    pending.code_hash = hash_otp(purpose="register", email=normalized, code=code)
    pending.expires_at = timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES)
    pending.attempts = 0
    pending.save(update_fields=["code_hash", "expires_at", "attempts", "updated_at"])

    _send_otp_email(
        to_email=normalized,
        subject="Your new Treeland verification code",
        message=(
            f"Your new Treeland email verification code is: {code}\n\n"
            f"This code will expire in {OTP_EXPIRY_MINUTES} minutes."
        ),
    )
    return pending


def verify_registration_otp(*, email: str, code: str):
    normalized = normalize_email(email)
    cleaned_code = code.strip()

    with transaction.atomic():
        pending = PendingRegistration.objects.select_for_update().filter(email=normalized).first()
        if pending is None:
            raise ValidationError(
                {"detail": "No pending registration found for this email. Please register again."}
            )

        if timezone.now() > pending.expires_at:
            raise ValidationError(
                {"code": "Verification code has expired. Please request a new code."}
            )

        if pending.attempts >= MAX_OTP_ATTEMPTS:
            raise ValidationError(
                {"code": "Too many invalid attempts. Please request a new verification code."}
            )

        if not verify_otp_hash(
            purpose="register",
            email=normalized,
            code=cleaned_code,
            expected_hash=pending.code_hash,
        ):
            pending.attempts += 1
            pending.save(update_fields=["attempts", "updated_at"])
            raise ValidationError({"code": "Invalid verification code."})

        if User.objects.filter(email__iexact=normalized).exists():
            pending.delete()
            raise ValidationError({"email": "A user with this email already exists."})

        user = User(
            email=normalized,
            first_name=pending.first_name,
            last_name=pending.last_name,
        )
        user.password = pending.password_hash
        user.save()
        pending.delete()
        return user


def request_password_reset(*, email: str) -> None:
    normalized = normalize_email(email)
    user = User.objects.filter(email__iexact=normalized, is_active=True).first()
    if user is None:
        return

    with transaction.atomic():
        PasswordResetOTP.objects.filter(user=user, is_used=False).update(is_used=True)
        code = generate_otp_code()
        expires_at = timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES)
        PasswordResetOTP.objects.create(
            user=user,
            code_hash=hash_otp(purpose="password_reset", email=normalized, code=code),
            expires_at=expires_at,
        )

    _send_otp_email(
        to_email=user.email,
        subject="Reset your Treeland password",
        message=(
            f"We received a request to reset your Treeland password.\n\n"
            f"Your password reset code is: {code}\n\n"
            f"This code will expire in {OTP_EXPIRY_MINUTES} minutes. "
            f"If you did not request a password reset, you can safely ignore this email."
        ),
    )


def confirm_password_reset(*, email: str, code: str, new_password: str):
    normalized = normalize_email(email)
    cleaned_code = code.strip()
    user = User.objects.filter(email__iexact=normalized, is_active=True).first()
    if user is None:
        raise ValidationError({"code": "Invalid or expired reset code."})

    with transaction.atomic():
        otp = (
            PasswordResetOTP.objects.select_for_update()
            .filter(user=user, is_used=False)
            .order_by("-created_at")
            .first()
        )
        if otp is None:
            raise ValidationError({"code": "Invalid or expired reset code."})

        if timezone.now() > otp.expires_at:
            otp.is_used = True
            otp.save(update_fields=["is_used", "updated_at"])
            raise ValidationError({"code": "Reset code has expired. Please request a new code."})

        if otp.attempts >= MAX_OTP_ATTEMPTS:
            raise ValidationError(
                {"code": "Too many invalid attempts. Please request a new reset code."}
            )

        if not verify_otp_hash(
            purpose="password_reset",
            email=normalized,
            code=cleaned_code,
            expected_hash=otp.code_hash,
        ):
            otp.attempts += 1
            otp.save(update_fields=["attempts", "updated_at"])
            raise ValidationError({"code": "Invalid or expired reset code."})

        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            raise ValidationError({"new_password": list(exc.messages)}) from exc

        user.set_password(new_password)
        user.save(update_fields=["password", "updated_at"])
        otp.is_used = True
        otp.save(update_fields=["is_used", "updated_at"])
        return user
