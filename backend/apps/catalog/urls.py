from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminProductViewSet,
    CategoryTreeView,
    CollectionViewSet,
    ProductReviewCreateView,
    ProductReviewDetailView,
    ProductViewSet,
)

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("collections", CollectionViewSet, basename="collection")
router.register("admin/products", AdminProductViewSet, basename="admin-product")

urlpatterns = [
    path("categories/tree/", CategoryTreeView.as_view(), name="category-tree"),
    path(
        "products/<slug:slug>/reviews/",
        ProductReviewCreateView.as_view(),
        name="product-review-create",
    ),
    path(
        "products/<slug:slug>/reviews/<uuid:pk>/",
        ProductReviewDetailView.as_view(),
        name="product-review-detail",
    ),
    path("", include(router.urls)),
]