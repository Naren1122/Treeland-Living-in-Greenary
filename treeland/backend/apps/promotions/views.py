from rest_framework import permissions, viewsets

from .models import Coupon
from .serializers import AdminCouponSerializer


class AdminCouponViewSet(viewsets.ModelViewSet):
    """Admin-only CRUD for promo coupons."""

    queryset = Coupon.objects.all()
    serializer_class = AdminCouponSerializer
    permission_classes = [permissions.IsAdminUser]
