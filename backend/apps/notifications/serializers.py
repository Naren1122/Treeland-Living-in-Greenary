from rest_framework import serializers

from .models import BackInStockAlert


class BackInStockSubscribeSerializer(serializers.Serializer):
    """Input payload for subscribing to an out-of-stock variant alert."""

    # when in views.py serializer.is_valid(...) call huda yo serializers le gatekeeper
    # ko kaam garxa like if variant_id, email exists or not else 400 bad request.
    variant_id = serializers.UUIDField()
    email = serializers.EmailField()


class BackInStockAlertResponseSerializer(serializers.ModelSerializer):
    """Output payload returned after creating or reusing a stock alert."""

    class Meta:
        model = BackInStockAlert
        fields = ["id", "variant", "email", "is_notified", "created_at"]
        read_only_fields = fields


class NewsletterSubscribeSerializer(serializers.Serializer):
    """Input payload for footer newsletter signup."""

    email = serializers.EmailField()


class NewsletterSubscribeResponseSerializer(serializers.Serializer):
    """Output payload delivering the WELCOME10 discount code."""

    email = serializers.EmailField(read_only=True)
    coupon_code = serializers.CharField(read_only=True)
    message = serializers.CharField(read_only=True)


class NewsletterStatusSerializer(serializers.Serializer):
    """Subscription status for the current user."""

    is_subscribed = serializers.BooleanField(read_only=True)
    coupon_code = serializers.CharField(read_only=True)


class RestockNotificationSerializer(serializers.ModelSerializer):
    """In-app restock notification item shown in the Navbar Bell and Pop-up card."""

    product_title = serializers.CharField(source="variant.product.title", read_only=True)
    product_slug = serializers.SlugField(source="variant.product.slug", read_only=True)
    pot_color = serializers.CharField(source="variant.pot_color", read_only=True)
    size = serializers.CharField(source="variant.size", read_only=True)
    product_image = serializers.SerializerMethodField()

    class Meta:
        model = BackInStockAlert
        fields = [
            "id",
            "product_title",
            "product_slug",
            "pot_color",
            "size",
            "product_image",
            "notified_at",
        ]
        read_only_fields = fields

    def get_product_image(self, obj: BackInStockAlert) -> str:
        for media in obj.variant.product.media.all():
            if media.media_type == "image":
                return media.url
        return ""