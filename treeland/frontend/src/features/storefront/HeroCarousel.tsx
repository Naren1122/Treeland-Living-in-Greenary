"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

import { BannerPromoMeta } from "./BannerPromoMeta";
import { type Banner, getBannerHref } from "./useStorefront";

interface HeroCarouselProps {
  banners: Banner[];
}

export function HeroCarousel({ banners }: HeroCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setActiveIndex(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  // Continuous autoplay slide effect (pauses on hover).
  useEffect(() => {
    if (!api || banners.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      api.scrollNext();
    }, 4500);
    return () => clearInterval(timer);
  }, [api, banners.length, isPaused]);

  if (banners.length === 0) return null;

  return (
    <div
      className="mx-auto max-w-7xl px-3 py-1.5 sm:px-6 sm:py-2"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <Carousel
        setApi={setApi}
        opts={{ loop: banners.length > 1, align: "start" }}
        className="relative w-full"
      >
        <CarouselContent>
          {banners.map((banner, index) => (
            <CarouselItem key={banner.id}>
              <div className="flex items-stretch justify-between gap-3 overflow-hidden rounded-xl border border-primary/15 bg-gradient-to-r from-primary/8 via-card to-accent/10 pr-3 shadow-xs sm:gap-5 sm:pr-12">
                <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
                  <div className="shrink-0 overflow-hidden bg-muted">
                    <Image
                      src={banner.image_url || "/hero-botanical.jpg"}
                      alt={banner.title}
                      width={480}
                      height={270}
                      priority={index === 0}
                      sizes="(max-width: 640px) 160px, 240px"
                      className="h-20 w-auto object-contain sm:h-28"
                    />
                  </div>

                  <div className="min-w-0 space-y-1 py-2">
                    <BannerPromoMeta banner={banner} />
                    <h2 className="truncate font-serif text-sm font-semibold text-primary sm:text-lg">
                      {banner.title}
                    </h2>
                    {banner.subtitle && (
                      <p className="hidden truncate text-xs text-muted-foreground sm:block">
                        {banner.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center py-2">
                  <Button
                    size="sm"
                    className="h-8 rounded-full px-3 text-xs sm:h-9 sm:px-5 sm:text-sm"
                    nativeButton={false}
                    render={<Link href={getBannerHref(banner)} />}
                  >
                    <span className="sm:hidden">Shop</span>
                    <span className="hidden sm:inline">
                      {banner.cta_text || "Shop Now"}
                    </span>
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        {banners.length > 1 && (
          <>
            <CarouselPrevious className="left-2 hidden h-7 w-7 border-primary/20 bg-background/95 shadow-none sm:inline-flex" />
            <CarouselNext className="right-2 hidden h-7 w-7 border-primary/20 bg-background/95 shadow-none sm:inline-flex" />
          </>
        )}
      </Carousel>

      {banners.length > 1 && (
        <div className="mt-1 flex items-center justify-center gap-1.5">
          {banners.map((banner, idx) => (
            <button
              key={banner.id}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => api?.scrollTo(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex
                  ? "w-5 bg-primary"
                  : "w-1.5 bg-primary/25 hover:bg-primary/50"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
