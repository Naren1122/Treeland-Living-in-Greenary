from rest_framework import serializers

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