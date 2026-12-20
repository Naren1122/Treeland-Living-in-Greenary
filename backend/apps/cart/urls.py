from django.urls import path

from .views import (
    CartCouponView,
    CartDetailView,
    CartItemCreateView,
    CartItemDetailView,
    CartMergeView,
    WishlistListView,
    WishlistToggleView,
)

urlpatterns = [
    path("cart/", CartDetailView.as_view(), name="cart-detail"),
    path("cart/items/", CartItemCreateView.as_view(), name="cart-item-create"),
    path("cart/items/<uuid:pk>/", CartItemDetailView.as_view(), name="cart-item-detail"),
    path("cart/coupon/", CartCouponView.as_view(), name="cart-coupon"),
    path("cart/merge/", CartMergeView.as_view(), name="cart-merge"),
    path("wishlist/", WishlistListView.as_view(), name="wishlist-list"),
    path("wishlist/toggle/", WishlistToggleView.as_view(), name="wishlist-toggle"),
]