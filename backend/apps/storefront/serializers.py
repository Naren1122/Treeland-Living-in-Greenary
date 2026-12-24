from django.core.files.storage import default_storage
from django.utils import timezone
from rest_framework import serializers

from .models import Banner, Lookbook, LookbookPin


def save_uploaded_image(image, folder: str, request) -> str:
    """Persist an uploaded CMS image and return its absolute URL (local or Cloudinary)."""
    saved_path = default_storage.save(f"storefront/{folder}/{image.name}", image)
    file_url = default_storage.url(saved_path)
    if file_url.startswith("http"):
        return file_url
    return request.build_absolute_uri(file_url) if request else file_url


class BannerSerializer(serializers.ModelSerializer):
    image = serializers.FileField(write_only=True, required=False)
    image_url = serializers.URLField(required=False, allow_blank=True)
    category_slug = serializers.SlugField(source="category.slug", read_only=True, default="")
    category_name = serializers.CharField(source="category.name", read_only=True, default="")

    class Meta:
        model = Banner
        fields = [
            "id",
            "title",
            "subtitle",
            "image",
            "image_url",
            "cta_text",
            "cta_link",
            "category",
            "category_slug",
            "category_name",
            "discount_percent",
            "ends_at",
            "display_order",
            "is_active",
        ]

    def validate_ends_at(self, value):
        if value is not None and value <= timezone.now():
            raise serializers.ValidationError("Sale end date must be in the future.")
        return value

    def validate(self, attrs):
        if self.instance is None and not attrs.get("image") and not attrs.get("image_url"):
            raise serializers.ValidationError({"image": "Please upload an image."})
        return attrs

    def create(self, validated_data):
        image = validated_data.pop("image", None)
        if image is not None:
            validated_data["image_url"] = save_uploaded_image(
                image, "banners", self.context.get("request")
            )
        category = validated_data.get("category")
        if not validated_data.get("cta_link"):
            validated_data["cta_link"] = (
                f"/collections/{category.slug}" if category else "/collections/all"
            )
        return super().create(validated_data)

    def update(self, instance, validated_data):
        image = validated_data.pop("image", None)
        if image is not None:
            validated_data["image_url"] = save_uploaded_image(
                image, "banners", self.context.get("request")
            )
        return super().update(instance, validated_data)

class LookbookPinSerializer(serializers.ModelSerializer):
    product_id = serializers.UUIDField(source="product.id", read_only=True)
    product_title = serializers.CharField(source="product.title", read_only=True)
    product_slug = serializers.SlugField(source="product.slug", read_only=True)
    product_price = serializers.SerializerMethodField()
    product_image = serializers.SerializerMethodField()

    class Meta:
        model = LookbookPin
        fields = [
             "id",
            "x_percent",
            "y_percent",
            "label",
            "product_id",
            "product_title",
            "product_slug",
            "product_price",
            "product_image",
        ]

    def get_product_price(self, obj: LookbookPin) -> str | None:
        """Uses prefetched variants (ordered by price) to avoid extra SQL queries."""
        variants = list(obj.product.variants.all())
        return str(variants[0].price) if variants else None

    def get_product_image(self, obj: LookbookPin) -> str | None:
        for media in obj.product.media.all():
            if media.media_type == "image":
                return media.url
        return None

class LookbookSerializer(serializers.ModelSerializer):
    pins = LookbookPinSerializer(many=True, read_only=True)
    image = serializers.FileField(write_only=True, required=False)
    before_image = serializers.FileField(write_only=True, required=False)
    image_url = serializers.URLField(required=False, allow_blank=True)
    before_image_url = serializers.URLField(required=False, allow_blank=True)

    class Meta:
        model = Lookbook
        fields = [
            "id",
            "title",
            "subtitle",
            "image",
            "before_image",
            "image_url",
            "before_image_url",
            "display_order",
            "is_active",
            "pins",
        ]

    def validate(self, attrs):
        if self.instance is None and not attrs.get("image") and not attrs.get("image_url"):
            raise serializers.ValidationError({"image": "Please upload an image."})
        return attrs

    def create(self, validated_data):
        request = self.context.get("request")
        image = validated_data.pop("image", None)
        before_image = validated_data.pop("before_image", None)
        if image is not None:
            validated_data["image_url"] = save_uploaded_image(image, "lookbooks", request)
        if before_image is not None:
            validated_data["before_image_url"] = save_uploaded_image(
                before_image, "lookbooks", request
            )
        return super().create(validated_data)

    def update(self, instance, validated_data):
        request = self.context.get("request")
        image = validated_data.pop("image", None)
        before_image = validated_data.pop("before_image", None)
        if image is not None:
            validated_data["image_url"] = save_uploaded_image(image, "lookbooks", request)
        if before_image is not None:
            validated_data["before_image_url"] = save_uploaded_image(
                before_image, "lookbooks", request
            )
        return super().update(instance, validated_data)


class AdminLookbookPinWriteSerializer(serializers.ModelSerializer):
    """Create or update a clickable hotspot pin on a lookbook."""

    class Meta:
        model = LookbookPin
        fields = ["id", "lookbook", "product", "x_percent", "y_percent", "label"]

class StorefrontHomeSerializer(serializers.Serializer):
    """Combined homepage CMS payload for OpenAPI schema generation."""

    # json ma banners key hunxa jasma dherai wota banners ko list aaucha.
    banners = BannerSerializer(many=True, read_only=True)
    lookbooks = LookbookSerializer(many=True, read_only=True)

class CurrencyRatesSerializer(serializers.Serializer):
    """Supported currency conversion rates relative to the base currency"""
    base = serializers.CharField(read_only=True)
    rates = serializers.DictField(
        child = serializers.DecimalField(max_digits=12,decimal_places=6,read_only=True)
    )    