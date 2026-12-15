from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AdminCouponViewSet

router = DefaultRouter()
router.register("admin/coupons", AdminCouponViewSet, basename="admin-coupon")

urlpatterns = [
    path("", include(router.urls)),
]
