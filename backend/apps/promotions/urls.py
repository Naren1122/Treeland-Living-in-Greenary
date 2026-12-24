from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AdminCouponViewSet, CouponPreviewView

router = DefaultRouter()
router.register("admin/coupons", AdminCouponViewSet, basename="admin-coupon")

urlpatterns = [
    path("promotions/preview/", CouponPreviewView.as_view(), name="coupon-preview"),
    path("", include(router.urls)),
]
