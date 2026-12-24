from django.contrib import admin
from django.core.cache import cache

from .models import Banner, Lookbook, LookbookPin

STOREFRONT_HOME_CACHE_KEY = "storefront:home"


class CacheInvalidatingAdmin(admin.ModelAdmin):
    """Clears cached homepage payload whenever CMS records change in Django Admin."""

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        cache.delete(STOREFRONT_HOME_CACHE_KEY)

    def delete_model(self, request, obj):
        super().delete_model(request, obj)
        cache.delete(STOREFRONT_HOME_CACHE_KEY)


@admin.register(Banner)
class BannerAdmin(CacheInvalidatingAdmin):
    list_display = (
        "title",
        "discount_percent",
        "category",
        "ends_at",
        "display_order",
        "is_active",
        "created_at",
    )
    list_filter = ("is_active",)
    list_editable = ("display_order", "is_active")
    search_fields = ("title", "subtitle")


class LookbookPinInline(admin.TabularInline):
    model = LookbookPin
    extra = 1
    autocomplete_fields = ("product",)


@admin.register(Lookbook)
class LookbookAdmin(CacheInvalidatingAdmin):
    list_display = ("title", "display_order", "is_active", "created_at")
    list_filter = ("is_active",)
    list_editable = ("display_order", "is_active")
    search_fields = ("title", "subtitle")
    inlines = [LookbookPinInline]
