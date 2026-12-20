from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import BackInStockAlert, NewsletterSubscriber
from .serializers import (
    BackInStockAlertResponseSerializer,
    BackInStockSubscribeSerializer,
    NewsletterStatusSerializer,
    NewsletterSubscribeResponseSerializer,
    NewsletterSubscribeSerializer,
    RestockNotificationSerializer,
)
from .services import subscribe_back_in_stock, subscribe_newsletter


class BackInStockSubscribeView(APIView):
    """Subscribe an email address to be notified when an out-of-stock variant restocks."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=BackInStockSubscribeSerializer,
        responses={
            200: BackInStockAlertResponseSerializer,
            201: BackInStockAlertResponseSerializer,
        },
    )
    def post(self, request):
        serializer = BackInStockSubscribeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        alert, created = subscribe_back_in_stock(
            variant_id=serializer.validated_data["variant_id"],
            email=serializer.validated_data["email"],
            user=request.user,
        )
        response_data = BackInStockAlertResponseSerializer(alert).data
        http_status = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(response_data, status=http_status)


class NewsletterSubscribeView(APIView):
    """Subscribe an email address to the newsletter and return the WELCOME10 coupon."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=NewsletterSubscribeSerializer,
        responses={
            200: NewsletterSubscribeResponseSerializer,
            201: NewsletterSubscribeResponseSerializer,
        },
    )
    def post(self, request):
        serializer = NewsletterSubscribeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        subscriber, created = subscribe_newsletter(
            email=serializer.validated_data["email"],
        )
        payload = {
            "email": subscriber.email,
            "coupon_code": subscriber.welcome_coupon_code,
            "message": (
                f"Subscribed! Use code {subscriber.welcome_coupon_code} for 10% off."
                if created
                else (
                    f"You are already subscribed! Use code "
                    f"{subscriber.welcome_coupon_code} for 10% off."
                )
            ),
        }
        response_data = NewsletterSubscribeResponseSerializer(payload).data
        http_status = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(response_data, status=http_status)


class NewsletterStatusView(APIView):
    """Return whether the authenticated user's email is subscribed to the newsletter."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(responses=NewsletterStatusSerializer)
    def get(self, request):
        if not request.user or not request.user.is_authenticated:
            return Response({"is_subscribed": False, "coupon_code": ""})

        subscriber = NewsletterSubscriber.objects.filter(
            email__iexact=request.user.email,
            is_active=True,
        ).first()
        return Response(
            {
                "is_subscribed": subscriber is not None,
                "coupon_code": subscriber.welcome_coupon_code if subscriber else "",
            }
        )


class MyRestockAlertsView(APIView):
    """Return unread back-in-stock notifications for the authenticated user."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses=RestockNotificationSerializer(many=True))
    def get(self, request):
        alerts = (
            BackInStockAlert.objects.select_related("variant__product")
            .prefetch_related("variant__product__media")
            .filter(
                Q(user=request.user) | Q(email__iexact=request.user.email),
                is_notified=True,
                is_read=False,
            )
            .order_by("-notified_at")
        )
        return Response(RestockNotificationSerializer(alerts, many=True).data)


class MarkRestockAlertReadView(APIView):
    """Mark a restock notification as read so it no longer appears in the Bell/Popup."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=None, responses={204: None})
    def post(self, request, pk):
        alert = get_object_or_404(
            BackInStockAlert,
            Q(user=request.user) | Q(email__iexact=request.user.email),
            pk=pk,
        )
        if not alert.is_read:
            alert.is_read = True
            alert.save(update_fields=["is_read", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)
