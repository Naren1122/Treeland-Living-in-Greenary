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
              <div className="flex items-center justify-between gap-2.5 overflow-hidden rounded-xl border border-primary/15 bg-gradient-to-r from-primary/8 via-card to-accent/10 px-2.5 py-2 shadow-xs sm:gap-4 sm:px-12 sm:py-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted sm:h-16 sm:w-24">
                    <Image
                      src={banner.image_url || "/hero-botanical.jpg"}
                      alt={banner.title}
                      fill
                      priority={index === 0}
                      sizes="(max-width: 640px) 56px, 96px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 space-y-0.5 sm:space-y-1">
                    <BannerPromoMeta banner={banner} />
                    <div className="flex items-baseline gap-2">
                      <h2 className="truncate font-serif text-sm font-semibold text-primary sm:text-lg">
                        {banner.title}
                      </h2>
                      {banner.subtitle && (
                        <p className="hidden truncate text-xs text-muted-foreground md:block">
                          {banner.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <Button
                  size="sm"
                  className="h-8 shrink-0 rounded-full px-3 text-xs sm:h-9 sm:px-5 sm:text-sm"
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
