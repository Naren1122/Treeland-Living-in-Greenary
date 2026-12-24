from django.contrib import admin

from .models import BackInStockAlert, NewsletterSubscriber


@admin.register(BackInStockAlert)
class BackInStockAlertAdmin(admin.ModelAdmin):
    list_display = ("email", "variant", "is_notified", "notified_at", "created_at")
    list_filter = ("is_notified",)
    search_fields = ("email", "variant__sku", "variant__product__title")
    readonly_fields = ("notified_at", "created_at", "updated_at")


@admin.register(NewsletterSubscriber)
class NewsletterSubscriberAdmin(admin.ModelAdmin):
    list_display = ("email", "welcome_coupon_code", "is_active", "created_at")
    list_filter = ("is_active",)
    search_fields = ("email",)
    readonly_fields = ("created_at", "updated_at")