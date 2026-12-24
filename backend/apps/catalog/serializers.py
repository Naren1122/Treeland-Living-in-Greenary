from django.core.files.storage import default_storage
from rest_framework import serializers

from apps.notifications.tasks import trigger_back_in_stock_notifications

from .models import Category, Collection, Product, ProductMedia, ProductVariant, Review


class CategoryTreeSerializer(serializers.ModelSerializer):
    # parent category vitra sub-category nested list banayera dinccha.
    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "image_url", "display_order", "children"]

    def get_children(self, obj) -> list[dict]:
        children = obj.children.all()
        return CategoryTreeSerializer(children, many=True).data


class CollectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Collection
        fields = ["id", "name", "slug", "description", "banner_url", "ends_at"]


class ProductMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductMedia
        fields = ["id", "variant", "media_type", "url", "alt_text", "display_order"]


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "sku",
            "pot_color",
            "pot_color_hex",
            "size",
            "price",
            "compare_at_price",
            "stock_qty",
            "is_preorder",
        ]


class ReviewSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    user_id = serializers.UUIDField(source="user.id", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "user_id", "rating", "comment", "author_name", "created_at"]
        read_only_fields = ["id", "user_id", "author_name", "created_at"]

    def get_author_name(self, obj) -> str:
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full_name or obj.user.email.split("@")[0]


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    media = ProductMediaSerializer(many=True, read_only=True)
    avg_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "title",
            "slug",
            "category_name",
            "category_slug",
            "pet_friendly",
            "light_level",
            "is_active",
            "variants",
            "media",
            "avg_rating",
            "review_count",
        ]


class ProductDetailSerializer(ProductListSerializer):
    collections = CollectionSerializer(many=True, read_only=True)
    reviews = ReviewSerializer(many=True, read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "description",
            "care_guide",
            "collections",
            "reviews",
        ]


class AdminProductReadSerializer(ProductListSerializer):
    """Admin list/detail serializer including editable fields like category ID and description."""

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "category",
            "description",
            "care_guide",
        ]


class AdminProductWriteSerializer(serializers.ModelSerializer):
    """Create a product with an optional initial variant and image URL."""

    sku = serializers.CharField(write_only=True, required=False)
    pot_color = serializers.CharField(write_only=True, required=False, default="Terracotta")
    pot_color_hex = serializers.CharField(write_only=True, required=False, default="#C86D51")
    size = serializers.ChoiceField(
        choices=ProductVariant.Size.choices,
        write_only=True,
        required=False,
        default=ProductVariant.Size.MEDIUM,
    )
    price = serializers.DecimalField(
        max_digits=10, decimal_places=2, write_only=True, required=False
    )
    compare_at_price = serializers.DecimalField(
        max_digits=10, decimal_places=2, write_only=True, required=False, allow_null=True
    )
    stock_qty = serializers.IntegerField(write_only=True, required=False, default=10, min_value=0)
    image = serializers.FileField(write_only=True, required=False)
    image_url = serializers.URLField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "care_guide",
            "category",
            "pet_friendly",
            "light_level",
            "is_active",
            "sku",
            "pot_color",
            "pot_color_hex",
            "size",
            "price",
            "compare_at_price",
            "stock_qty",
            "image",
            "image_url",
        ]
        read_only_fields = ["id"]

    def create(self, validated_data):
        sku = validated_data.pop("sku", None)
        pot_color = validated_data.pop("pot_color", "Terracotta")
        pot_color_hex = validated_data.pop("pot_color_hex", "#C86D51")
        size = validated_data.pop("size", ProductVariant.Size.MEDIUM)
        price = validated_data.pop("price", None)
        compare_at_price = validated_data.pop("compare_at_price", None)
        stock_qty = validated_data.pop("stock_qty", 10)
        image = validated_data.pop("image", None)
        image_url = validated_data.pop("image_url", "")

        product = super().create(validated_data)
        if sku and price is not None:
            ProductVariant.objects.create(
                product=product,
                sku=sku,
                pot_color=pot_color,
                pot_color_hex=pot_color_hex,
                size=size,
                price=price,
                compare_at_price=compare_at_price,
                stock_qty=stock_qty,
            )

        resolved_url = image_url
        if image is not None:
            saved_path = default_storage.save(f"products/{product.slug}/{image.name}", image)
            file_url = default_storage.url(saved_path)
            request = self.context.get("request")
            resolved_url = (
                file_url
                if file_url.startswith("http")
                else (request.build_absolute_uri(file_url) if request else file_url)
            )

        if resolved_url:
            ProductMedia.objects.create(
                product=product,
                media_type=ProductMedia.MediaType.IMAGE,
                url=resolved_url,
                alt_text=product.title,
            )
        return product

    def update(self, instance, validated_data):
        sku = validated_data.pop("sku", None)
        pot_color = validated_data.pop("pot_color", None)
        pot_color_hex = validated_data.pop("pot_color_hex", None)
        size = validated_data.pop("size", None)
        price = validated_data.pop("price", None)
        compare_at_price_provided = "compare_at_price" in validated_data
        compare_at_price = validated_data.pop("compare_at_price", None)
        stock_qty = validated_data.pop("stock_qty", None)
        image = validated_data.pop("image", None)
        image_url = validated_data.pop("image_url", "")

        product = super().update(instance, validated_data)

        first_variant = product.variants.first()
        if first_variant is not None:
            old_stock = first_variant.stock_qty
            if sku is not None:
                first_variant.sku = sku
            if pot_color is not None:
                first_variant.pot_color = pot_color
            if pot_color_hex is not None:
                first_variant.pot_color_hex = pot_color_hex
            if size is not None:
                first_variant.size = size
            if price is not None:
                first_variant.price = price
            if compare_at_price_provided:
                first_variant.compare_at_price = compare_at_price
            if stock_qty is not None:
                first_variant.stock_qty = stock_qty
            first_variant.save()
            if old_stock == 0 and first_variant.stock_qty > 0:
                trigger_back_in_stock_notifications(first_variant.id)
        elif sku and price is not None:
            ProductVariant.objects.create(
                product=product,
                sku=sku,
                pot_color=pot_color or "Terracotta",
                pot_color_hex=pot_color_hex or "#C86D51",
                size=size or ProductVariant.Size.MEDIUM,
                price=price,
                compare_at_price=compare_at_price,
                stock_qty=stock_qty if stock_qty is not None else 10,
            )

        resolved_url = image_url
        if image is not None:
            saved_path = default_storage.save(f"products/{product.slug}/{image.name}", image)
            file_url = default_storage.url(saved_path)
            request = self.context.get("request")
            resolved_url = (
                file_url
                if file_url.startswith("http")
                else (request.build_absolute_uri(file_url) if request else file_url)
            )

        if resolved_url:
            ProductMedia.objects.create(
                product=product,
                media_type=ProductMedia.MediaType.IMAGE,
                url=resolved_url,
                alt_text=product.title,
            )
        return product