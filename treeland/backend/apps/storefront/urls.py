from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminBannerViewSet,
    AdminLookbookPinViewSet,
    AdminLookbookViewSet,
    CurrencyRatesView,
    StorefrontHomeView,
)

router = DefaultRouter()
router.register("storefront/admin/banners", AdminBannerViewSet, basename="admin-banner")
router.register("storefront/admin/lookbooks", AdminLookbookViewSet, basename="admin-lookbook")
router.register("storefront/admin/pins", AdminLookbookPinViewSet, basename="admin-lookbook-pin")

urlpatterns = [
    path("storefront/home/", StorefrontHomeView.as_view(), name="storefront-home"),
    path("currencies/rates/", CurrencyRatesView.as_view(), name="currency-rates"),
    path("", include(router.urls)),
]
