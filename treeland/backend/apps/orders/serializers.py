from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    """Serialize an immutable OrderItem snapshot."""

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product_title",
            "sku",
            "pot_color",
            "size",
            "unit_price",
            "quantity",
            "line_total",
        ]


class OrderSerializer(serializers.ModelSerializer):
    """Serialize Order receipt with itemized snapshots and shipping address."""

    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "email",
            "shipping_full_name",
            "shipping_phone",
            "shipping_street_line_1",
            "shipping_street_line_2",
            "shipping_city",
            "shipping_state",
            "shipping_postal_code",
            "shipping_country",
            "payment_method",
            "status",
            "coupon_code",
            "subtotal",
            "discount",
            "total",
            "items",
            "created_at",
        ]


class CheckoutSerializer(serializers.Serializer):
    """Validate shipping details (and optional Buy Now item) for POST /api/v1/checkout/."""

    email = serializers.EmailField()
    shipping_full_name = serializers.CharField(max_length=150)
    shipping_phone = serializers.CharField(max_length=30)
    shipping_street_line_1 = serializers.CharField(max_length=255)
    shipping_street_line_2 = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=""
    )
    shipping_city = serializers.CharField(max_length=100)
    shipping_state = serializers.CharField(max_length=100)
    shipping_postal_code = serializers.CharField(max_length=20)
    shipping_country = serializers.CharField(max_length=100)
    variant_id = serializers.UUIDField(required=False)
    quantity = serializers.IntegerField(min_value=1, required=False, default=1)
    coupon_code = serializers.CharField(
        max_length=40, required=False, allow_blank=True, default=""
    )


class AdminOrderStatusSerializer(serializers.Serializer):
    """Validate admin status update on PATCH /api/v1/admin/orders/<id>/."""

    status = serializers.ChoiceField(
        choices=[
            Order.Status.SHIPPED,
            Order.Status.DELIVERED,
            Order.Status.CANCELLED,
        ]
    )
