from django.contrib import admin

from .models import CouponUsage, Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    can_delete = False
    readonly_fields = (
        "variant",
        "product_title",
        "sku",
        "pot_color",
        "size",
        "unit_price",
        "quantity",
        "line_total",
    )


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "order_number",
        "email",
        "payment_method",
        "status",
        "total",
        "created_at",
    )
    list_filter = ("status", "payment_method")
    search_fields = ("order_number", "email", "shipping_full_name")
    raw_id_fields = ("user", "coupon")
    readonly_fields = (
        "order_number",
        "subtotal",
        "discount",
        "total",
        "created_at",
        "updated_at",
    )
    inlines = [OrderItemInline]


@admin.register(CouponUsage)
class CouponUsageAdmin(admin.ModelAdmin):
    list_display = ("coupon", "user", "order", "created_at")
    search_fields = ("coupon__code", "user__email", "order__order_number")
    raw_id_fields = ("coupon", "user", "order")