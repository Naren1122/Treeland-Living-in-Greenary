from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.promotions.services import validate_and_calculate_discount

from .models import CartItem, WishlistItem
from .serializers import (
    AddCartItemSerializer,
    ApplyCouponSerializer,
    CartSerializer,
    UpdateCartItemSerializer,
    WishlistItemSerializer,
    WishlistToggleSerializer,
)
from .services import (
    _cart_queryset,
    add_or_update_item,
    calculate_cart_totals,
    get_or_create_cart,
    merge_guest_cart,
)


# updated cart response ,after user add, delete the plant
def _cart_response(cart, status_code=status.HTTP_200_OK):
    fresh_cart = _cart_queryset().get(pk=cart.pk)
    return Response(CartSerializer(fresh_cart).data, status=status_code)


class CartDetailView(APIView):
    """Return the active user or guest cart."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(responses=CartSerializer)
    def get(self, request):
        cart, _ = get_or_create_cart(request.user, request.headers.get("X-Cart-Token"))
        return _cart_response(cart)


class CartItemCreateView(APIView):
    """Add a variant to the active cart (enforcing stock limits)."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(request=AddCartItemSerializer, responses=CartSerializer)
    def post(self, request):
        serializer = AddCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart, _ = get_or_create_cart(request.user, request.headers.get("X-Cart-Token"))
        add_or_update_item(
            cart,
            str(serializer.validated_data["variant_id"]),
            serializer.validated_data["quantity"],
            increment=True,
        )
        return _cart_response(cart, status_code=status.HTTP_201_CREATED)


class CartItemDetailView(APIView):
    """Update quantity or remove an item from the active cart."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(request=UpdateCartItemSerializer, responses=CartSerializer)
    def patch(self, request, pk):
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart, _ = get_or_create_cart(request.user, request.headers.get("X-Cart-Token"))
        item = get_object_or_404(CartItem, pk=pk, cart=cart)
        add_or_update_item(
            cart,
            str(item.variant_id),
            serializer.validated_data["quantity"],
            increment=False,
        )
        return _cart_response(cart)

    @extend_schema(responses=CartSerializer)
    def delete(self, request, pk):
        cart, _ = get_or_create_cart(request.user, request.headers.get("X-Cart-Token"))
        item = get_object_or_404(CartItem, pk=pk, cart=cart)
        item.delete()
        return _cart_response(cart)


class CartCouponView(APIView):
    """Apply or remove a promo coupon on the active cart."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(request=ApplyCouponSerializer, responses=CartSerializer)
    def post(self, request):
        serializer = ApplyCouponSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart, _ = get_or_create_cart(request.user, request.headers.get("X-Cart-Token"))
        totals = calculate_cart_totals(cart)
        cart_items = [(item.variant, item.quantity) for item in cart.items.all()]
        coupon, _ = validate_and_calculate_discount(
            serializer.validated_data["code"],
            totals["subtotal"],
            items=cart_items,
            user_email=request.user.email if request.user.is_authenticated else None,
        )
        cart.coupon = coupon
        cart.save(update_fields=["coupon", "updated_at"])
        return _cart_response(cart)

    @extend_schema(responses=CartSerializer)
    def delete(self, request):
        cart, _ = get_or_create_cart(request.user, request.headers.get("X-Cart-Token"))
        cart.coupon = None
        cart.save(update_fields=["coupon", "updated_at"])
        return _cart_response(cart)


class CartMergeView(APIView):
    """Merge a guest X-Cart-Token cart into the logged-in user's cart."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=None, responses=CartSerializer)
    def post(self, request):
        cart = merge_guest_cart(request.user, request.headers.get("X-Cart-Token"))
        return _cart_response(cart)


class WishlistListView(generics.ListAPIView):
    """List the authenticated user's saved wishlist plants."""

    serializer_class = WishlistItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            WishlistItem.objects.filter(user=self.request.user)
            .select_related("product__category")
            .prefetch_related("product__variants", "product__media")
        )


class WishlistToggleView(APIView):
    """Add or remove a plant from the authenticated user's wishlist."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=WishlistToggleSerializer)
    def post(self, request):
        serializer = WishlistToggleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = get_object_or_404(
            Product, pk=serializer.validated_data["product_id"], is_active=True
        )
        existing = WishlistItem.objects.filter(user=request.user, product=product).first()
        if existing:
            existing.delete()
            return Response({"wishlisted": False})
        WishlistItem.objects.create(user=request.user, product=product)
        return Response({"wishlisted": True}, status=status.HTTP_201_CREATED)