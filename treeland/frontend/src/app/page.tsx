"use client";

import { ArrowRight, Droplets, Leaf, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { HeroEditorialCopy } from "@/components/layout/HeroEditorialCopy";
import { RevealOnScroll } from "@/components/layout/RevealOnScroll";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryCard } from "@/features/catalog/CategoryCard";
import { ProductCard } from "@/features/catalog/ProductCard";
import { useCategoryTree, useProducts } from "@/features/catalog/useProducts";
import { HeroCarousel } from "@/features/storefront/HeroCarousel";
import { LookbookSection } from "@/features/storefront/LookbookSection";
import { PromoBannerPopup } from "@/features/storefront/PromoBannerPopup";
import { useActiveBanners, useStorefrontHome } from "@/features/storefront/useStorefront";

const CARE_PILLARS = [
  {
    icon: Sun,
    title: "Light & Placement",
    description:
      "Every plant ships with honest light-level guidance so you can match foliage to bright windows or shaded corners.",
  },
  {
    icon: Droplets,
    title: "Mindful Watering",
    description:
      "Breathable soil blends and drainage-ready ceramic pots help prevent overwatering and keep roots thriving.",
  },
  {
    icon: Leaf,
    title: "Acclimated for Homes",
    description:
      "Grown in calm nursery conditions and hand-inspected before delivery so leaves arrive vibrant and pest-free.",
  },
];

const emptySubscribe = () => () => {};

export default function HomePage() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { data: productsData, isPending: productsLoading } = useProducts({ page_size: 4 });
  const { data: categories, isPending: categoriesLoading } = useCategoryTree();
  const { data: storefrontData } = useStorefrontHome();
  const activeBanners = useActiveBanners(storefrontData?.banners ?? []);

  const showProductsSkeleton = !mounted || productsLoading;
  const showCategoriesSkeleton = !mounted || categoriesLoading;

  const featuredProducts = mounted ? (productsData?.results ?? []) : [];
  const visibleCategories = mounted ? (categories ?? []).slice(0, 4) : [];
  const categoryGridClass =
    visibleCategories.length === 1
      ? "md:grid-cols-1"
      : visibleCategories.length === 2
        ? "md:grid-cols-2"
        : visibleCategories.length === 3
          ? "md:grid-cols-3"
          : "md:grid-cols-2 lg:grid-cols-4";
  const plantersCategory = visibleCategories.find(
    (c) => c.slug.includes("planter") || c.slug.includes("pot")
  );

  return (
    <div className="space-y-10 pb-12 sm:space-y-14 sm:pb-16">
      {mounted && activeBanners.length > 0 && (
        <PromoBannerPopup banners={activeBanners} />
      )}

      <div>
        {/* Compact Promo Banner Strip (below Navbar, above Hero) */}
        {mounted && activeBanners.length > 0 && (
          <section className="border-b border-border bg-background">
            <HeroCarousel banners={activeBanners} />
          </section>
        )}

        {/* Editorial Hero */}
        <section className="border-b border-border bg-muted/35">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pt-4 pb-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:pt-5 lg:pb-10">
          <RevealOnScroll className="lg:col-span-7">
            <div className="relative aspect-[16/10] max-h-[380px] w-full overflow-hidden rounded-lg shadow-sm">
              <Image
                src="/hero-botanical.jpg"
                alt="Sunlit minimalist living room with Monstera and fiddle-leaf fig in ceramic planters"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            </div>
          </RevealOnScroll>

          <HeroEditorialCopy />
        </div>
        </section>
      </div>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6">
        <RevealOnScroll>
          <SectionHeading
            title="Shop by Category"
            subtitle="Thoughtfully grouped by light, size, and ceramic pairing."
            withSeparator
          />
        </RevealOnScroll>
        {showCategoriesSkeleton ? (
          <div className="flex gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible md:pb-0">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton
                key={i}
                className="aspect-[4/3] w-[78vw] max-w-xs shrink-0 rounded-lg md:w-auto md:max-w-none"
              />
            ))}
          </div>
        ) : visibleCategories.length > 0 ? (
          <div
            className={`flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:gap-5 md:overflow-visible md:pb-0 ${categoryGridClass}`}
          >
            {visibleCategories.map((category, index) => (
              <RevealOnScroll
                key={category.id}
                delayMs={index * 120}
                className="w-[78vw] max-w-xs shrink-0 snap-start md:w-auto md:max-w-none"
              >
                <CategoryCard
                  category={category}
                  imageSrc={
                    category.slug === "planters"
                      ? "/category-planters.jpg"
                      : index % 2 === 0
                        ? "/category-indoor.jpg"
                        : "/category-planters.jpg"
                  }
                />
              </RevealOnScroll>
            ))}
          </div>
        ) : null}
      </section>

      {/* Bestselling Plants */}
      <section className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6">
        <RevealOnScroll>
          <SectionHeading
            title="Curated Favorites"
            subtitle="Healthy, nursery-acclimated specimens ready for your home."
            withSeparator
            meta={
              <Button
                variant="default"
                size="sm"
                className="rounded-full px-4 shadow-xs"
                nativeButton={false}
                render={<Link href="/collections/all" />}
              >
                View All
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            }
          />
        </RevealOnScroll>

        {showProductsSkeleton ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {featuredProducts.map((product, index) => (
              <RevealOnScroll key={product.id} delayMs={index * 120}>
                <ProductCard product={product} />
              </RevealOnScroll>
            ))}
          </div>
        )}
      </section>

      {/* Lookbook & Before/After */}
      {mounted && (storefrontData?.lookbooks.length ?? 0) > 0 && (
        <LookbookSection lookbooks={storefrontData!.lookbooks} />
      )}

      {/* Sticky Editorial Split: Philosophy & Care Pillars */}
      <section className="border-y border-border bg-muted/60">
        <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:py-12">
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <RevealOnScroll>
              <div className="relative aspect-[4/3] max-h-[360px] w-full overflow-hidden rounded-lg bg-card shadow-sm">
                <Image
                  src="/story-botanical.jpg"
                  alt="Artisan terracotta and ceramic planters on oak potting bench"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            </RevealOnScroll>
          </div>

          <div className="space-y-10 lg:col-span-7 lg:pl-4">
            <RevealOnScroll className="space-y-5">
              <p className="text-xs font-semibold tracking-widest text-accent uppercase">
                Our Botanical Philosophy
              </p>
              <h2 className="font-serif text-2xl leading-tight font-bold text-foreground sm:text-3xl">
                Potted with intention, paired with timeless ceramic forms.
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                We believe living greenery should feel effortless. Each Treeland plant is
                matched with a breathable ceramic vessel, clear care instructions, and
                attentive local delivery.
              </p>
              <div className="pt-1">
                <Button
                  variant="secondary"
                  nativeButton={false}
                  render={
                    <Link
                      href={`/collections/${plantersCategory?.slug ?? "all"}`}
                    />
                  }
                >
                  {plantersCategory
                    ? `Discover ${plantersCategory.name}`
                    : "Explore All Collections"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </RevealOnScroll>

            <div className="space-y-4 border-t border-border pt-8">
              <RevealOnScroll>
                <h3 className="font-serif text-2xl font-medium text-primary">
                  Designed to Thrive Indoors
                </h3>
              </RevealOnScroll>
              <div className="space-y-4">
                {CARE_PILLARS.map((pillar, index) => {
                  const Icon = pillar.icon;
                  return (
                    <RevealOnScroll key={pillar.title} delayMs={index * 90}>
                      <Card className="rounded-lg border-border bg-card shadow-none">
                        <CardContent className="flex items-start gap-4 p-5">
                          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-primary">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="font-serif text-xl font-medium text-primary">
                              {pillar.title}
                            </h4>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                              {pillar.description}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </RevealOnScroll>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
