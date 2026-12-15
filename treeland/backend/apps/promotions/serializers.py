from rest_framework import serializers

from .models import Coupon


class AdminCouponSerializer(serializers.ModelSerializer):
    """Admin serializer for creating, toggling, and listing promo coupons."""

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
            "created_at",
        ]
        read_only_fields = ["id", "used_count", "created_at"]
