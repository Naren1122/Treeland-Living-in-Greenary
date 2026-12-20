from decimal import Decimal

from drf_spectacular.utils import extend_schema
from rest_framework import permissions, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import ProductVariant
from apps.storefront.services import get_effective_variant_price

from .models import Coupon
from .serializers import (
    AdminCouponSerializer,
    CouponPreviewResponseSerializer,
    CouponPreviewSerializer,
)
from .services import validate_and_calculate_discount


class AdminCouponViewSet(viewsets.ModelViewSet):
    """Admin-only CRUD for promo coupons."""

    queryset = Coupon.objects.all()
    serializer_class = AdminCouponSerializer
    permission_classes = [permissions.IsAdminUser]


class CouponPreviewView(APIView):
    """Preview a coupon discount for Express (Buy Now) checkout."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=CouponPreviewSerializer,
        responses=CouponPreviewResponseSerializer,
    )
    def post(self, request):
        serializer = CouponPreviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        variant = (
            ProductVariant.objects.select_related("product__category")
            .filter(pk=serializer.validated_data["variant_id"])
            .first()
        )
        if not variant:
            raise ValidationError({"variant_id": "Selected product is no longer available."})

        qty = serializer.validated_data["quantity"]
        unit_price = get_effective_variant_price(variant)
        subtotal = unit_price * qty
        coupon, discount = validate_and_calculate_discount(
            serializer.validated_data["code"],
            subtotal,
            items=[(variant, qty)],
            user_email=request.user.email if request.user.is_authenticated else None,
        )
        total = max(subtotal - discount, Decimal("0.00"))
        return Response(
            CouponPreviewResponseSerializer(
                {
                    "code": coupon.code,
                    "subtotal": subtotal,
                    "discount": discount,
                    "total": total,
                }
            ).data
        )
