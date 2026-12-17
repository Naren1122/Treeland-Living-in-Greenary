from drf_spectacular.utils import extend_schema
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.services import get_or_create_cart

from .models import Order
from .serializers import AdminOrderStatusSerializer, CheckoutSerializer, OrderSerializer
from .services import cancel_order, create_checkout_order, update_order_status_by_admin


class CheckoutView(APIView):
    """Create a confirmed Cash on Delivery order from the active cart."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(request=CheckoutSerializer, responses=OrderSerializer)
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart, _ = get_or_create_cart(request.user, request.headers.get("X-Cart-Token"))
        order = create_checkout_order(
            cart=cart,
            user=request.user,
            shipping_data=dict(serializer.validated_data),
        )
        fresh_order = Order.objects.prefetch_related("items").get(pk=order.pk)
        return Response(OrderSerializer(fresh_order).data, status=status.HTTP_201_CREATED)


class OrderViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """List, retrieve, cancel, or delete the authenticated user's past orders."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items")

    def destroy(self, request, *args, **kwargs):
        """Only allow deleting delivered or cancelled orders."""
        order = self.get_object()
        if order.status not in (Order.Status.DELIVERED, Order.Status.CANCELLED):
            raise ValidationError(
                {"detail": "Active orders cannot be deleted until delivered or cancelled."}
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["post"], url_path="cancel")
    @extend_schema(request=None, responses=OrderSerializer)
    def cancel(self, request, pk=None):
        """Cancel a confirmed order and restore stock and coupon usage."""
        order = self.get_object()
        updated = cancel_order(order)
        fresh = self.get_queryset().get(pk=updated.pk)
        return Response(OrderSerializer(fresh).data)

    @action(detail=False, methods=["delete"], url_path="clear")
    def clear(self, request):
        """Delete delivered or cancelled orders belonging to the authenticated user."""
        self.get_queryset().filter(
            status__in=[Order.Status.DELIVERED, Order.Status.CANCELLED]
        ).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminOrderViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """Admin-only viewset to inspect all customer orders and update delivery status."""

    permission_classes = [permissions.IsAdminUser]
    search_fields = ["order_number", "email", "shipping_full_name"]

    def get_queryset(self):
        return Order.objects.all().prefetch_related("items")

    def get_serializer_class(self):
        if self.action in ("update", "partial_update"):
            return AdminOrderStatusSerializer
        return OrderSerializer

    @extend_schema(request=AdminOrderStatusSerializer, responses=OrderSerializer)
    def partial_update(self, request, *args, **kwargs):
        order = self.get_object()
        serializer = AdminOrderStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = update_order_status_by_admin(order, serializer.validated_data["status"])
        fresh = self.get_queryset().get(pk=updated.pk)
        return Response(OrderSerializer(fresh).data)
