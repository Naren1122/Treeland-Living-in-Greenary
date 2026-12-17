from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.db.models import Avg, Count, Min
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import filters, generics, parsers, permissions, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .filters import ProductFilter
from .models import Category, Collection, Product, Review
from .serializers import (
    AdminProductReadSerializer,
    AdminProductWriteSerializer,
    CategoryTreeSerializer,
    CollectionSerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    ReviewSerializer,
)

# unique key name used to save and look up the category tree in Redis.
CATEGORY_TREE_CACHE_KEY = "catalog:category_tree"


class CategoryTreeView(generics.ListAPIView):
    """Return nested category tree for the mega-menu (Redis-cached)."""

    serializer_class = CategoryTreeSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(parent__isnull=True).prefetch_related("children")

    def list(self, request, *args, **kwargs):
        cached = cache.get(CATEGORY_TREE_CACHE_KEY)
        if cached is not None:
            return Response(cached)
        serializer = self.get_serializer(self.get_queryset(), many=True)
        cache.set(CATEGORY_TREE_CACHE_KEY, serializer.data, timeout=3600)
        return Response(serializer.data)


class CollectionViewSet(viewsets.ReadOnlyModelViewSet):
    """List or retrieve curated collections by slug."""

    queryset = Collection.objects.all()
    serializer_class = CollectionSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"


class ProductOrderingFilter(filters.OrderingFilter):
    """Order by annotated min_price instead of variants__price to avoid duplicate JOIN rows.

    eutai plant ko size ausar different huna sakxa so when sort out price
    avoid showing same duplicate plant.
    """

    def get_ordering(self, request, queryset, view):
        ordering = super().get_ordering(request, queryset, view)
        if not ordering:
            return ordering
        return [field.replace("variants__price", "min_price") for field in ordering]


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    """List, filter, search, and retrieve products with zero N+1 queries."""

    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"
    filterset_class = ProductFilter
    filter_backends = [
        *viewsets.ReadOnlyModelViewSet.filter_backends,
        ProductOrderingFilter,
    ]
    search_fields = ["title", "description", "variants__sku"]
    ordering_fields = ["created_at", "variants__price", "avg_rating"]

    def get_queryset(self):
        return (
            Product.objects.filter(is_active=True)
            .select_related("category")
            .prefetch_related("variants", "media", "collections", "reviews__user")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                review_count=Count("reviews", distinct=True),
                min_price=Min("variants__price"),
            )
            .distinct().order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ProductDetailSerializer
        return ProductListSerializer


class ProductReviewCreateView(generics.CreateAPIView):
    """Create a review for a product (1 per authenticated user)."""

    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=ReviewSerializer, responses=ReviewSerializer)
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

    def perform_create(self, serializer):
        product = get_object_or_404(Product, slug=self.kwargs["slug"], is_active=True)
        try:
            with transaction.atomic():
                serializer.save(user=self.request.user, product=product)
        except IntegrityError as exc:
            raise ValidationError("You have already reviewed this product.") from exc


class IsReviewAuthor(permissions.BasePermission):
    """Allow only the review author to edit or delete their review."""

    def has_object_permission(self, request, view, obj):
        return obj.user_id == request.user.id


class ProductReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update, or delete the authenticated user's review."""

    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated, IsReviewAuthor]

    def get_queryset(self):
        return Review.objects.select_related("user", "product").filter(
            product__slug=self.kwargs["slug"],
            product__is_active=True,
        )


class AdminProductViewSet(viewsets.ModelViewSet):
    """Admin-only CRUD for products (strictly guarded by IsAdminUser)."""

    permission_classes = [permissions.IsAdminUser]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]
    search_fields = ["title", "slug", "category__name"]
    lookup_field = "slug"

    def get_queryset(self):
        return (
            Product.objects.all()
            .select_related("category")
            .prefetch_related("variants", "media", "collections")
            .annotate(
                avg_rating=Avg("reviews__rating"),
                review_count=Count("reviews", distinct=True),
                min_price=Min("variants__price"),
            )
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return AdminProductWriteSerializer
        return AdminProductReadSerializer