from datetime import timedelta

from django.core.cache import cache
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.catalog.models import Category, Collection, Product, ProductMedia, ProductVariant
from apps.catalog.views import CATEGORY_TREE_CACHE_KEY


class Command(BaseCommand):
    help = "Seed Treeland with sample categories, collections, plants, variants, and media."

    def handle(self, *args, **options):
        indoor, _ = Category.objects.get_or_create(
            slug="indoor-plants",
            defaults={"name": "Indoor Plants", "display_order": 1},
        )
        low_light, _ = Category.objects.get_or_create(
            slug="low-light",
            defaults={"name": "Low Light", "parent": indoor, "display_order": 1},
        )
        pet_friendly_cat, _ = Category.objects.get_or_create(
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

        extra_plants = [
            {
                "slug": "fiddle-leaf-fig",
                "title": "Fiddle Leaf Fig",
                "description": "Sculptural indoor tree with broad violin-shaped leaves.",
                "care_guide": "Bright indirect light; water when top 2 inches dry.",
                "category": indoor,
                "pet_friendly": False,
                "light_level": Product.LightLevel.BRIGHT,
                "sku": "FLF-TER-L",
                "pot_color": "Terracotta",
                "pot_color_hex": "#C86D51",
                "size": ProductVariant.Size.LARGE,
                "price": "85.00",
                "stock_qty": 7,
                "url": "https://images.unsplash.com/photo-1597055181300-e3633a917c9c?w=800",
            },
            {
                "slug": "snake-plant-laurentii",
                "title": "Snake Plant Laurentii",
                "description": "Upright architectural leaves with golden-yellow edges.",
                "care_guide": "Thrives in low to bright light; water every 2-3 weeks.",
                "category": low_light,
                "pet_friendly": False,
                "light_level": Product.LightLevel.LOW,
                "sku": "SNK-CHR-M",
                "pot_color": "Charcoal",
                "pot_color_hex": "#2C2C2C",
                "size": ProductVariant.Size.MEDIUM,
                "price": "36.00",
                "stock_qty": 15,
                "url": "https://images.unsplash.com/photo-1593482892290-f54927ae1bb6?w=800",
            },
            {
                "slug": "zz-plant-zamioculcas",
                "title": "ZZ Plant",
                "description": "Glossy dark green foliage that tolerates low light.",
                "care_guide": "Let soil dry completely between waterings.",
                "category": low_light,
                "pet_friendly": False,
                "light_level": Product.LightLevel.LOW,
                "sku": "ZZP-FOR-M",
                "pot_color": "Forest Green",
                "pot_color_hex": "#1E3A2F",
                "size": ProductVariant.Size.MEDIUM,
                "price": "42.00",
                "stock_qty": 9,
                "url": "https://images.unsplash.com/photo-1632207691143-643e2a9a9361?w=800",
            },
            {
                "slug": "golden-pothos",
                "title": "Golden Pothos",
                "description": "Trailing heart-shaped vines with marbled gold variegation.",
                "care_guide": "Easy-care; water weekly in low to medium light.",
                "category": low_light,
                "pet_friendly": False,
                "light_level": Product.LightLevel.LOW,
                "sku": "POT-SAG-S",
                "pot_color": "Sage",
                "pot_color_hex": "#6B8E78",
                "size": ProductVariant.Size.SMALL,
                "price": "24.00",
                "stock_qty": 18,
                "url": "https://images.unsplash.com/photo-1614594895304-fe7116ac3b58?w=800",
            },
            {
                "slug": "parlor-palm",
                "title": "Parlor Palm",
                "description": "Airy, tropical fronds safe for curious pets.",
                "care_guide": "Medium indirect light; keep soil lightly moist.",
                "category": pet_friendly_cat,
                "pet_friendly": True,
                "light_level": Product.LightLevel.MEDIUM,
                "sku": "PLM-SND-M",
                "pot_color": "Sand",
                "pot_color_hex": "#D6C3A5",
                "size": ProductVariant.Size.MEDIUM,
                "price": "38.00",
                "stock_qty": 11,
                "url": "https://images.unsplash.com/photo-1587334207407-deb137a955ba?w=800",
            },
            {
                "slug": "boston-fern",
                "title": "Boston Fern",
                "description": "Lush cascading fronds ideal for bright bathrooms.",
                "care_guide": "Loves humidity; mist often and keep soil damp.",
                "category": pet_friendly_cat,
                "pet_friendly": True,
                "light_level": Product.LightLevel.MEDIUM,
                "sku": "FRN-CRM-M",
                "pot_color": "Cream",
                "pot_color_hex": "#EDE8DF",
                "size": ProductVariant.Size.MEDIUM,
                "price": "32.00",
                "stock_qty": 4,
                "url": "https://images.unsplash.com/photo-1509423350716-97f9360b4e09?w=800",
            },
            {
                "slug": "spider-plant",
                "title": "Spider Plant",
                "description": "Arching variegated ribbons with baby plantlets.",
                "care_guide": "Bright to medium indirect light; water weekly.",
                "category": pet_friendly_cat,
                "pet_friendly": True,
                "light_level": Product.LightLevel.MEDIUM,
                "sku": "SPD-TER-S",
                "pot_color": "Terracotta",
                "pot_color_hex": "#C86D51",
                "size": ProductVariant.Size.SMALL,
                "price": "22.00",
                "stock_qty": 14,
                "url": "https://images.unsplash.com/photo-1572688484438-313a6e50c333?w=800",
            },
            {
                "slug": "rubber-tree-burgundy",
                "title": "Burgundy Rubber Tree",
                "description": "Deep wine-tinted glossy leaves with sturdy upright stems.",
                "care_guide": "Bright indirect light; wipe leaves monthly.",
                "category": indoor,
                "pet_friendly": False,
                "light_level": Product.LightLevel.BRIGHT,
                "sku": "RBR-CHR-L",
                "pot_color": "Charcoal",
                "pot_color_hex": "#2C2C2C",
                "size": ProductVariant.Size.LARGE,
                "price": "64.00",
                "stock_qty": 6,
                "url": "https://images.unsplash.com/photo-1614594975525-e45190c55d0b?w=800",
            },
            {
                "slug": "peace-lily",
                "title": "Peace Lily",
                "description": "Elegant white spathes and deep green foliage.",
                "care_guide": "Low to medium light; water when leaves droop slightly.",
                "category": low_light,
                "pet_friendly": False,
                "light_level": Product.LightLevel.LOW,
                "sku": "PCL-CRM-M",
                "pot_color": "Cream",
                "pot_color_hex": "#EDE8DF",
                "size": ProductVariant.Size.MEDIUM,
                "price": "35.00",
                "stock_qty": 10,
                "url": "https://images.unsplash.com/photo-1593691509543-c55fb32d8de5?w=800",
            },
            {
                "slug": "bird-of-paradise",
                "title": "Bird of Paradise",
                "description": "Dramatic banana-like leaves for sunlit corners.",
                "care_guide": "Needs bright light; water every 1-2 weeks.",
                "category": indoor,
                "pet_friendly": False,
                "light_level": Product.LightLevel.BRIGHT,
                "sku": "BOP-FOR-L",
                "pot_color": "Forest Green",
                "pot_color_hex": "#1E3A2F",
                "size": ProductVariant.Size.LARGE,
                "price": "95.00",
                "stock_qty": 5,
                "url": "https://images.unsplash.com/photo-1545241047-6083a3684587?w=800",
            },
            {
                "slug": "pilea-peperomioides",
                "title": "Chinese Money Plant",
                "description": "Playful coin-shaped leaves on slender petioles.",
                "care_guide": "Rotate weekly for even growth in bright indirect light.",
                "category": pet_friendly_cat,
                "pet_friendly": True,
                "light_level": Product.LightLevel.BRIGHT,
                "sku": "PIL-SAG-S",
                "pot_color": "Sage",
                "pot_color_hex": "#6B8E78",
                "size": ProductVariant.Size.SMALL,
                "price": "26.00",
                "stock_qty": 16,
                "url": "https://images.unsplash.com/photo-1614594895304-fe7116ac3b58?w=800",
            },
            {
                "slug": "philodendron-brasil",
                "title": "Philodendron Brasil",
                "description": "Fast-growing trailing vine with lime and emerald stripes.",
                "care_guide": "Medium indirect light; water when top inch is dry.",
                "category": low_light,
                "pet_friendly": False,
                "light_level": Product.LightLevel.MEDIUM,
                "sku": "PHB-SND-S",
                "pot_color": "Sand",
                "pot_color_hex": "#D6C3A5",
                "size": ProductVariant.Size.SMALL,
                "price": "27.00",
                "stock_qty": 13,
                "url": "https://images.unsplash.com/photo-1598880940371-c756e015faf1?w=800",
            },
            {
                "slug": "cast-iron-plant",
                "title": "Cast Iron Plant",
                "description": "Nearly indestructible deep green blades for shady rooms.",
                "care_guide": "Tolerates low light and irregular watering.",
                "category": pet_friendly_cat,
                "pet_friendly": True,
                "light_level": Product.LightLevel.LOW,
                "sku": "CST-CHR-M",
                "pot_color": "Charcoal",
                "pot_color_hex": "#2C2C2C",
                "size": ProductVariant.Size.MEDIUM,
                "price": "44.00",
                "stock_qty": 8,
                "url": "https://images.unsplash.com/photo-1593482892290-f54927ae1bb6?w=800",
            },
            {
                "slug": "string-of-pearls",
                "title": "String of Pearls",
                "description": "Trailing succulent beads perfect for sunny shelves.",
                "care_guide": "Bright light; water sparingly when pearls soften.",
                "category": indoor,
                "pet_friendly": False,
                "light_level": Product.LightLevel.BRIGHT,
                "sku": "SOP-TER-S",
                "pot_color": "Terracotta",
                "pot_color_hex": "#C86D51",
                "size": ProductVariant.Size.SMALL,
                "price": "25.00",
                "stock_qty": 2,
                "url": "https://images.unsplash.com/photo-1509423350716-97f9360b4e09?w=800",
            },
            {
                "slug": "areca-palm",
                "title": "Areca Palm",
                "description": "Feathery golden-green fronds that naturally humidify air.",
                "care_guide": "Bright indirect light; water when top inch dries.",
                "category": pet_friendly_cat,
                "pet_friendly": True,
                "light_level": Product.LightLevel.BRIGHT,
                "sku": "ARC-SND-L",
                "pot_color": "Sand",
                "pot_color_hex": "#D6C3A5",
                "size": ProductVariant.Size.LARGE,
                "price": "74.00",
                "stock_qty": 5,
                "url": "https://images.unsplash.com/photo-1587334207407-deb137a955ba?w=800",
            },
            {
                "slug": "peperomia-obtusifolia",
                "title": "Baby Rubber Plant",
                "description": "Compact succulent-like leaves that are safe for pets.",
                "care_guide": "Medium light; let top half of soil dry out.",
                "category": pet_friendly_cat,
                "pet_friendly": True,
                "light_level": Product.LightLevel.MEDIUM,
                "sku": "PEP-SAG-S",
                "pot_color": "Sage",
                "pot_color_hex": "#6B8E78",
                "size": ProductVariant.Size.SMALL,
                "price": "24.00",
                "stock_qty": 19,
                "url": "https://images.unsplash.com/photo-1572688484438-313a6e50c333?w=800",
            },
            {
                "slug": "alocasia-polly",
                "title": "Alocasia Polly",
                "description": "Arrowhead leaves with striking silver-white veins.",
                "care_guide": "Bright indirect light and high humidity.",
                "category": indoor,
                "pet_friendly": False,
                "light_level": Product.LightLevel.BRIGHT,
                "sku": "ALO-FOR-M",
                "pot_color": "Forest Green",
                "pot_color_hex": "#1E3A2F",
                "size": ProductVariant.Size.MEDIUM,
                "price": "46.00",
                "stock_qty": 0,
                "url": "https://images.unsplash.com/photo-1632207691143-643e2a9a9361?w=800",
            },
            {
                "slug": "prayer-plant-maranta",
                "title": "Red Prayer Plant",
                "description": "Velvety patterned leaves that fold upright at night.",
                "care_guide": "Medium indirect light; keep soil evenly moist.",
                "category": pet_friendly_cat,
                "pet_friendly": True,
                "light_level": Product.LightLevel.MEDIUM,
                "sku": "MAR-CRM-S",
                "pot_color": "Cream",
                "pot_color_hex": "#EDE8DF",
                "size": ProductVariant.Size.SMALL,
                "price": "31.00",
                "stock_qty": 12,
                "url": "https://images.unsplash.com/photo-1598880940371-c756e015faf1?w=800",
            },
            {
                "slug": "terracotta-cylinder-pot",
                "title": "Terracotta Cylinder Pot",
                "description": "Breathable unglazed clay planter with matching saucer.",
                "care_guide": "Ideal for succulents and moisture-sensitive roots.",
                "category": planters,
                "pet_friendly": True,
                "light_level": Product.LightLevel.MEDIUM,
                "sku": "POT-TER-L",
                "pot_color": "Terracotta",
                "pot_color_hex": "#C86D51",
                "size": ProductVariant.Size.LARGE,
                "price": "39.00",
                "stock_qty": 22,
                "url": "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800",
            },
            {
                "slug": "minimalist-stoneware-pot",
                "title": "Minimalist Stoneware Pot",
                "description": "Matte speckled ceramic planter for modern interiors.",
                "care_guide": "Includes drainage hole and bamboo catch tray.",
                "category": planters,
                "pet_friendly": True,
                "light_level": Product.LightLevel.MEDIUM,
                "sku": "POT-SLT-M",
                "pot_color": "Slate",
                "pot_color_hex": "#5A6B7C",
                "size": ProductVariant.Size.MEDIUM,
                "price": "33.00",
                "stock_qty": 14,
                "url": "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800",
            },
        ]

        for item in extra_plants:
            product, _ = Product.objects.get_or_create(
                slug=item["slug"],
                defaults={
                    "title": item["title"],
                    "description": item["description"],
                    "care_guide": item["care_guide"],
                    "category": item["category"],
                    "pet_friendly": item["pet_friendly"],
                    "light_level": item["light_level"],
                },
            )
            product.collections.add(best_sellers)
            variant, _ = ProductVariant.objects.get_or_create(
                sku=item["sku"],
                defaults={
                    "product": product,
                    "pot_color": item["pot_color"],
                    "pot_color_hex": item["pot_color_hex"],
                    "size": item["size"],
                    "price": item["price"],
                    "stock_qty": item["stock_qty"],
                },
            )
            ProductMedia.objects.get_or_create(
                product=product,
                variant=variant,
                media_type=ProductMedia.MediaType.IMAGE,
                defaults={
                    "url": item["url"],
                    "alt_text": item["title"],
                    "display_order": 1,
                },
            )

        cache.delete(CATEGORY_TREE_CACHE_KEY)
        self.stdout.write(self.style.SUCCESS("Successfully seeded Treeland catalog!"))