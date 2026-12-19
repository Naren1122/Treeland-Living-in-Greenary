from rest_framework import serializers

from .models import Coupon


class AdminCouponSerializer(serializers.ModelSerializer):
    """Admin serializer for creating, toggling, and listing promo coupons."""

    category_name = serializers.CharField(source="category.name", read_only=True, default="")

    class Meta:
        model = Coupon
        fields = [
            "id",
            "code",
            "discount_type",
            "discount_value",
            "min_spend",
            "max_uses",
            "used_count",
            "expires_at",
            "is_active",
            "category",
            "category_name",
            "created_at",
        ]
        read_only_fields = ["id", "used_count", "category_name", "created_at"]


class CouponPreviewSerializer(serializers.Serializer):
    """Input payload for previewing a coupon discount on a Buy Now item."""

    code = serializers.CharField(max_length=40)
    variant_id = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1, default=1)


class CouponPreviewResponseSerializer(serializers.Serializer):
    """Output payload showing calculated discount and totals."""

    code = serializers.CharField(read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    discount = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
