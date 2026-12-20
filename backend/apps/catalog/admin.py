from django.contrib import admin
from django.core.cache import cache

from apps.notifications.tasks import trigger_back_in_stock_notifications

from .models import Category, Collection, Product, ProductMedia, ProductVariant, Review
from .views import CATEGORY_TREE_CACHE_KEY


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "parent", "display_order")
    list_filter = ("parent",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        cache.delete(CATEGORY_TREE_CACHE_KEY)

    def delete_model(self, request, obj):
        super().delete_model(request, obj)
        cache.delete(CATEGORY_TREE_CACHE_KEY)


@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "ends_at", "created_at")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1


class ProductMediaInline(admin.TabularInline):
    model = ProductMedia
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "light_level", "pet_friendly", "is_active", "created_at")
    list_filter = ("is_active", "pet_friendly", "light_level", "category")
    search_fields = ("title", "slug", "description")
    prepopulated_fields = {"slug": ("title",)}
    filter_horizontal = ("collections",)
    inlines = [ProductVariantInline, ProductMediaInline]

    def save_formset(self, request, form, formset, change):
        restocked_variant_ids = []
        if formset.model is ProductVariant:
            for inline_form in formset.forms:
                if (
                    inline_form.cleaned_data
                    and not inline_form.cleaned_data.get("DELETE", False)
                    and "stock_qty" in inline_form.changed_data
                ):
                    old_stock = inline_form.initial.get("stock_qty") or 0
                    new_stock = inline_form.cleaned_data.get("stock_qty") or 0
                    if old_stock == 0 and new_stock > 0 and inline_form.instance.pk:
                        restocked_variant_ids.append(inline_form.instance.pk)

        super().save_formset(request, form, formset, change)

        for variant_id in restocked_variant_ids:
            trigger_back_in_stock_notifications(variant_id)


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("product", "user", "rating", "created_at")
    list_filter = ("rating",)
    search_fields = ("product__title", "user__email", "comment")
