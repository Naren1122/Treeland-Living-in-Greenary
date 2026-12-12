from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.catalog.models import Category, Collection, Product, ProductMedia, ProductVariant


class Command(BaseCommand):
    help = "Seed Treeland with sample categories, collections, plants, variants, and media."

    def handle(self, *args, **options):
        indoor, _ = Category.objects.get_or_create(
            slug="indoor-plants",
            defaults={"name": "Indoor Plants", "display_order": 1},
        )
        Category.objects.get_or_create(
            slug="low-light",
            defaults={"name": "Low Light", "parent": indoor, "display_order": 1},
        )
        Category.objects.get_or_create(
            slug="pet-friendly",
            defaults={"name": "Pet Friendly", "parent": indoor, "display_order": 2},
        )
        planters, _ = Category.objects.get_or_create(
            slug="planters",
            defaults={"name": "Planters", "display_order": 2},
        )

        best_sellers, _ = Collection.objects.get_or_create(
            slug="best-sellers",
            defaults={"name": "Best Sellers", "description": "Customer favorite greenery."},
        )
        flash_sale, _ = Collection.objects.get_or_create(
            slug="spring-flash-sale",
            defaults={
                "name": "Spring Flash Sale",
                "description": "Limited-time botanical offers.",
                "ends_at": timezone.now() + timedelta(days=3),
            },
        )

        # Product 1: Monstera Deliciosa
        monstera, _ = Product.objects.get_or_create(
            slug="monstera-deliciosa",
            defaults={
                "title": "Monstera Deliciosa",
                "description": "Iconic split-leaf tropical plant for bright living spaces.",
                "care_guide": (
                    "Water weekly when top 2 inches of soil are dry. Bright indirect light."
                ),
                "category": indoor,
                "pet_friendly": False,
                "light_level": Product.LightLevel.BRIGHT,
            },
        )
        monstera.collections.add(best_sellers, flash_sale)

        m_terra, _ = ProductVariant.objects.get_or_create(
            sku="MON-TER-M",
            defaults={
                "product": monstera,
                "pot_color": "Terracotta",
                "pot_color_hex": "#C86D51",
                "size": ProductVariant.Size.MEDIUM,
                "price": "48.00",
                "compare_at_price": "58.00",
                "stock_qty": 3,
            },
        )
        m_forest, _ = ProductVariant.objects.get_or_create(
            sku="MON-FOR-L",
            defaults={
                "product": monstera,
                "pot_color": "Forest Green",
                "pot_color_hex": "#1E3A2F",
                "size": ProductVariant.Size.LARGE,
                "price": "68.00",
                "stock_qty": 12,
            },
        )
        ProductMedia.objects.get_or_create(
            product=monstera,
            variant=m_terra,
            media_type=ProductMedia.MediaType.IMAGE,
            defaults={
                "url": "https://images.unsplash.com/photo-1614594975525-e45190c55d0b?w=800",
                "alt_text": "Monstera in Terracotta Pot",
                "display_order": 1,
            },
        )
        ProductMedia.objects.get_or_create(
            product=monstera,
            variant=m_forest,
            media_type=ProductMedia.MediaType.IMAGE,
            defaults={
                "url": "https://images.unsplash.com/photo-1545241047-6083a3684587?w=800",
                "alt_text": "Monstera in Forest Green Pot",
                "display_order": 2,
            },
        )
        ProductMedia.objects.get_or_create(
            product=monstera,
            media_type=ProductMedia.MediaType.MODEL_3D,
            defaults={
                "url": "https://modelviewer.dev/shared-assets/models/Astronaut.glb",
                "alt_text": "Monstera 3D Preview",
                "display_order": 3,
            },
        )

        # Product 2: Calathea Orbifolia (Pet-friendly, Low/Medium light)
        calathea, _ = Product.objects.get_or_create(
            slug="calathea-orbifolia",
            defaults={
                "title": "Calathea Orbifolia",
                "description": "Lush striped foliage that is safe for cats and dogs.",
                "care_guide": "Keep soil evenly moist and mist leaves weekly.",
                "category": indoor,
                "pet_friendly": True,
                "light_level": Product.LightLevel.LOW,
            },
        )
        calathea.collections.add(best_sellers)

        c_sage, _ = ProductVariant.objects.get_or_create(
            sku="CAL-SAG-S",
            defaults={
                "product": calathea,
                "pot_color": "Sage",
                "pot_color_hex": "#6B8E78",
                "size": ProductVariant.Size.SMALL,
                "price": "34.00",
                "stock_qty": 0,
                "is_preorder": True,
            },
        )
        ProductMedia.objects.get_or_create(
            product=calathea,
            variant=c_sage,
            media_type=ProductMedia.MediaType.IMAGE,
            defaults={
                "url": "https://images.unsplash.com/photo-1598880940371-c756e015faf1?w=800",
                "alt_text": "Calathea in Sage Pot",
                "display_order": 1,
            },
        )

        # Product 3: Ceramic Planter
        pot, _ = Product.objects.get_or_create(
            slug="artisan-ceramic-planter",
            defaults={
                "title": "Artisan Ceramic Planter",
                "description": "Hand-glazed stoneware planter with drainage saucer.",
                "category": planters,
                "pet_friendly": True,
                "light_level": Product.LightLevel.MEDIUM,
            },
        )
        pot_var, _ = ProductVariant.objects.get_or_create(
            sku="POT-CRM-M",
            defaults={
                "product": pot,
                "pot_color": "Cream",
                "pot_color_hex": "#FAF9F6",
                "size": ProductVariant.Size.MEDIUM,
                "price": "28.00",
                "stock_qty": 20,
            },
        )
        ProductMedia.objects.get_or_create(
            product=pot,
            variant=pot_var,
            media_type=ProductMedia.MediaType.IMAGE,
            defaults={
                "url": "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800",
                "alt_text": "Artisan Ceramic Planter",
                "display_order": 1,
            },
        )

        self.stdout.write(self.style.SUCCESS("Successfully seeded Treeland catalog!"))