from decimal import Decimal

from rest_framework import serializers

from apps.catalog.serializers import ProductListSerializer
from apps.storefront.services import get_effective_variant_price

from .models import Cart, CartItem, WishlistItem
from .services import calculate_cart_totals


class CartItemSerializer(serializers.ModelSerializer):
    """Serialize a CartItem using prefetched variant/product/media (zero extra queries)."""

    variant_id = serializers.UUIDField(source="variant.id", read_only=True)
    sku = serializers.CharField(source="variant.sku", read_only=True)
    product_title = serializers.CharField(source="variant.product.title", read_only=True)
    product_slug = serializers.SlugField(source="variant.product.slug", read_only=True)
    pot_color = serializers.CharField(source="variant.pot_color", read_only=True)
    pot_color_hex = serializers.CharField(source="variant.pot_color_hex", read_only=True)
    size = serializers.CharField(source="variant.size", read_only=True)
    unit_price = serializers.SerializerMethodField()
    stock_qty = serializers.IntegerField(source="variant.stock_qty", read_only=True)
    is_preorder = serializers.BooleanField(source="variant.is_preorder", read_only=True)
    line_total = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            "id",
            "variant_id",
            "sku",
            "product_title",
            "product_slug",
            "pot_color",
            "pot_color_hex",
            "size",
            "unit_price",
            "stock_qty",
            "is_preorder",
            "quantity",
            "line_total",
            "image_url",
        ]

    def get_unit_price(self, obj: CartItem) -> Decimal:
        return get_effective_variant_price(obj.variant)

    def get_line_total(self, obj: CartItem) -> Decimal:
        return get_effective_variant_price(obj.variant) * obj.quantity

    def get_image_url(self, obj: CartItem) -> str:
        media_list = [
            m for m in obj.variant.product.media.all() if m.media_type == "image"
        ]
        variant_img = next((m for m in media_list if m.variant_id == obj.variant_id), None)
        chosen = variant_img or (media_list[0] if media_list else None)
        return chosen.url if chosen else ""


class CartSerializer(serializers.ModelSerializer):
    """Serialize full Cart with items, applied coupon, and server-computed totals."""

    cart_token = serializers.UUIDField(source="session_token", read_only=True)
    coupon_code = serializers.SerializerMethodField()
    items = CartItemSerializer(many=True, read_only=True)
    item_count = serializers.SerializerMethodField()
    subtotal = serializers.SerializerMethodField()
    discount = serializers.SerializerMethodField()
    total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = [
            "id",
            "cart_token",
            "coupon_code",
            "items",
            "item_count",
            "subtotal",
            "discount",
            "total",
        ]

    def _get_totals(self, obj: Cart) -> dict[str, Decimal]:
        cache_attr = f"_totals_{obj.pk}"
        if not hasattr(self, cache_attr):
            setattr(self, cache_attr, calculate_cart_totals(obj))
        return getattr(self, cache_attr)

    def get_coupon_code(self, obj: Cart) -> str | None:
        return obj.coupon.code if obj.coupon else None

    def get_item_count(self, obj: Cart) -> int:
        return sum(item.quantity for item in obj.items.all())

    def get_subtotal(self, obj: Cart) -> Decimal:
        return self._get_totals(obj)["subtotal"]

    def get_discount(self, obj: Cart) -> Decimal:
        return self._get_totals(obj)["discount"]

    def get_total(self, obj: Cart) -> Decimal:
        return self._get_totals(obj)["total"]


class AddCartItemSerializer(serializers.Serializer):
    variant_id = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1, default=1)


class UpdateCartItemSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1)


class ApplyCouponSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=40)


class WishlistItemSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)

    class Meta:
        model = WishlistItem
        fields = ["id", "product", "created_at"]


class WishlistToggleSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()