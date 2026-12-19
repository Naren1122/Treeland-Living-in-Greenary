from decimal import Decimal

from django.core.cache import cache
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from drf_spectacular.utils import extend_schema
from rest_framework import parsers, permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Banner, Lookbook, LookbookPin
from .serializers import (
    AdminLookbookPinWriteSerializer,
    BannerSerializer,
    CurrencyRatesSerializer,
    LookbookSerializer,
    StorefrontHomeSerializer,
)

STOREFRONT_HOME_CACHE_KEY = "storefront:home"
CURRENCY_RATES_CACHE_KEY = "storefront:currency_rates"

DEFAULT_CURRENCY_RATES = {
    "base": "USD",
    "rates": {
        "USD": Decimal("1.000000"),
    },
}


def purge_expired_banners() -> None:
    """Delete banners whose sale countdown has ended and clear homepage cache if needed."""
    deleted_count, _ = Banner.objects.filter(
        ends_at__isnull=False,
        ends_at__lte=timezone.now(),
    ).delete()
    if deleted_count:
        cache.delete(STOREFRONT_HOME_CACHE_KEY)


def _cached_payload_has_expired_banner(cached: dict) -> bool:
    now = timezone.now()
    for banner in cached.get("banners", []):
        ends_at_raw = banner.get("ends_at")
        if ends_at_raw:
            ends_at = parse_datetime(ends_at_raw)
            if ends_at and ends_at <= now:
                return True
    return False


class StorefrontHomeView(APIView):
    """Return active homepage banners and lookbooks (Redis-cached)."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(responses=StorefrontHomeSerializer)
    def get(self, request):
        cached = cache.get(STOREFRONT_HOME_CACHE_KEY)
        if cached is not None and not _cached_payload_has_expired_banner(cached):
            return Response(cached)

        purge_expired_banners()
        banners = Banner.objects.select_related("category").filter(is_active=True)
        lookbooks = Lookbook.objects.filter(is_active=True).prefetch_related(
            "pins__product__variants",
            "pins__product__media",
        )
        serializer = StorefrontHomeSerializer(
            {"banners": banners, "lookbooks": lookbooks}
        )
        cache.set(STOREFRONT_HOME_CACHE_KEY, serializer.data, timeout=3600)
        return Response(serializer.data)


class CurrencyRatesView(APIView):
    """Return supported currency conversion rates relative to USD."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(responses=CurrencyRatesSerializer)
    def get(self, request):
        cached = cache.get(CURRENCY_RATES_CACHE_KEY)
        if cached is not None:
            return Response(cached)

        serializer = CurrencyRatesSerializer(DEFAULT_CURRENCY_RATES)
        cache.set(CURRENCY_RATES_CACHE_KEY, serializer.data, timeout=3600)
        return Response(serializer.data)


class CacheInvalidatingAdminViewSet(viewsets.ModelViewSet):
    """Shared admin ModelViewSet that clears cached homepage CMS data on writes."""

    permission_classes = [permissions.IsAdminUser]

    def perform_create(self, serializer):
        super().perform_create(serializer)
        cache.delete(STOREFRONT_HOME_CACHE_KEY)

    def perform_update(self, serializer):
        super().perform_update(serializer)
        cache.delete(STOREFRONT_HOME_CACHE_KEY)

    def perform_destroy(self, instance):
        super().perform_destroy(instance)
        cache.delete(STOREFRONT_HOME_CACHE_KEY)


class AdminBannerViewSet(CacheInvalidatingAdminViewSet):
    """Admin CRUD for homepage hero banners and flash-sale timers."""

    serializer_class = BannerSerializer
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]

    def get_queryset(self):
        purge_expired_banners()
        return Banner.objects.select_related("category").all()


class AdminLookbookViewSet(CacheInvalidatingAdminViewSet):
    """Admin CRUD for homepage lookbooks and before/after sliders."""

    queryset = Lookbook.objects.prefetch_related(
        "pins__product__variants",
        "pins__product__media",
    )
    serializer_class = LookbookSerializer
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]


class AdminLookbookPinViewSet(CacheInvalidatingAdminViewSet):
    """Admin CRUD for clickable hotspot pins inside a lookbook."""

    queryset = LookbookPin.objects.select_related("lookbook", "product")
    serializer_class = AdminLookbookPinWriteSerializer