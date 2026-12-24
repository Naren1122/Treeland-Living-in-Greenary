# generics: pre-build so u dont have to write post, get, update, patch.
# viewsets: Combine all CRUD actions(list, create, retrieve, update, destroy) into single class
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Address
from .serializers import (
    AddressSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    ResendRegistrationCodeSerializer,
    UserSerializer,
    VerifyRegistrationSerializer,
)
from .services import (
    confirm_password_reset,
    create_pending_registration,
    request_password_reset,
    resend_registration_otp,
    verify_registration_otp,
)


class LoginView(TokenObtainPairView):
    throttle_scope = "auth"


class RegisterView(APIView):
    """Initiate registration by sending a 6-digit OTP to the user's email."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"
    serializer_class = RegisterSerializer

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pending = create_pending_registration(**serializer.validated_data)
        return Response(
            {
                "detail": "Verification code sent to your email.",
                "email": pending.email,
            },
            status=status.HTTP_202_ACCEPTED,
        )


class VerifyRegistrationView(APIView):
    """Verify the registration OTP, create the user account, and return JWT tokens."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"
    serializer_class = VerifyRegistrationSerializer

    def post(self, request):
        serializer = VerifyRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = verify_registration_otp(**serializer.validated_data)
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class ResendRegistrationCodeView(APIView):
    """Resend a fresh 6-digit OTP for a pending registration."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"
    serializer_class = ResendRegistrationCodeSerializer

    def post(self, request):
        serializer = ResendRegistrationCodeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        resend_registration_otp(**serializer.validated_data)
        return Response(
            {"detail": "A new verification code has been sent to your email."},
            status=status.HTTP_200_OK,
        )


class PasswordResetRequestView(APIView):
    """Request a 6-digit password reset OTP via email."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"
    serializer_class = PasswordResetRequestSerializer

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request_password_reset(**serializer.validated_data)
        return Response(
            {
                "detail": "If an account with that email exists, a password reset code has been sent."
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    """Verify a password reset OTP and set a new password."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"
    serializer_class = PasswordResetConfirmSerializer

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        confirm_password_reset(**serializer.validated_data)
        return Response(
            {"detail": "Password has been reset successfully."},
            status=status.HTTP_200_OK,
        )


class MeView(generics.RetrieveUpdateAPIView):
    """Get or update the currently authenticated user's profile."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class AddressViewSet(viewsets.ModelViewSet):
    """CRUD for the authenticated user's saved addresses."""

    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        if serializer.validated_data.get("is_default"):
            Address.objects.filter(user=self.request.user, is_default=True).update(
                is_default=False
            )
        serializer.save(user=self.request.user)

    def perform_update(self, serializer):
        if serializer.validated_data.get("is_default"):
            Address.objects.filter(user=self.request.user, is_default=True).exclude(
                pk=serializer.instance.pk
            ).update(is_default=False)
        serializer.save()
