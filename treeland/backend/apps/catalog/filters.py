import django_filters

from .models import Product


class ProductFilter(django_filters.FilterSet):
    # iexact means i = case insensitive and exact means full match.
    category = django_filters.CharFilter(field_name="category__slug", lookup_expr="iexact")
    collection = django_filters.CharFilter(
        field_name="collections__slug", lookup_expr="iexact"
    )
    size = django_filters.CharFilter(field_name="variants__size", lookup_expr="iexact")
    pot_color = django_filters.CharFilter(
        field_name="variants__pot_color", lookup_expr="iexact"
    )
    min_price = django_filters.NumberFilter(field_name="variants__price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="variants__price", lookup_expr="lte")

    class Meta:
        model = Product
        fields = [
            "category",
            "collection",
            "light_level",
            "pet_friendly",
            "size",
            "pot_color",
            "min_price",
            "max_price",
        ]