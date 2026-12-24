"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { CategoryTree } from "@/features/catalog/types";
import { useCategoryTree } from "@/features/catalog/useProducts";
import { apiFetch } from "@/lib/api-client";
import type { components } from "@/types/api";

export type StorefrontHome = components["schemas"]["StorefrontHome"];
export type Banner = components["schemas"]["Banner"];
export type Lookbook = components["schemas"]["Lookbook"];
export type LookbookPin = components["schemas"]["LookbookPin"];
export type CurrencyRates = components["schemas"]["CurrencyRates"];

export function getBannerHref(banner: Banner): string {
  if (banner.category_slug) {
    return `/collections/${banner.category_slug}`;
  }
  return banner.cta_link || "/collections/all";
}

/**
 * Filters out expired banners in real time and invalidates storefront queries
 * the moment the nearest banner countdown reaches zero.
 */
export function useActiveBanners(banners: Banner[]): Banner[] {
  const queryClient = useQueryClient();
  const [expiredIds, setExpiredIds] = useState<Record<string, boolean>>({});

  const activeBanners = useMemo(
    () => banners.filter((b) => !expiredIds[b.id]),
    [banners, expiredIds]
  );

  useEffect(() => {
    const now = Date.now();
    const expiredNow = activeBanners.filter(
      (b) => b.ends_at && new Date(b.ends_at).getTime() <= now
    );

    if (expiredNow.length > 0) {
      const nextMap: Record<string, boolean> = {};
      for (const b of expiredNow) nextMap[b.id] = true;
      const t = setTimeout(() => {
        setExpiredIds((prev) => ({ ...prev, ...nextMap }));
        queryClient.invalidateQueries({ queryKey: ["storefront", "home"] });
        queryClient.invalidateQueries({ queryKey: ["admin", "storefront"] });
      }, 0);
      return () => clearTimeout(t);
    }

    const nextExpiry = activeBanners
      .map((b) => (b.ends_at ? new Date(b.ends_at).getTime() : Infinity))
      .reduce((min, ts) => Math.min(min, ts), Infinity);

    if (!Number.isFinite(nextExpiry)) return;

    const timer = setTimeout(() => {
      const current = Date.now();
      const newlyExpired: Record<string, boolean> = {};
      for (const b of activeBanners) {
        if (b.ends_at && new Date(b.ends_at).getTime() <= current) {
          newlyExpired[b.id] = true;
        }
      }
      setExpiredIds((prev) => ({ ...prev, ...newlyExpired }));
      queryClient.invalidateQueries({ queryKey: ["storefront", "home"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "storefront"] });
    }, Math.max(0, nextExpiry - now) + 50);

    return () => clearTimeout(timer);
  }, [activeBanners, queryClient]);

  return activeBanners;
}

export function useStorefrontHome() {
  return useQuery({
    queryKey: ["storefront", "home"],
    queryFn: () => apiFetch<StorefrontHome>("/storefront/home/"),
    staleTime: 5 * 60 * 1000,
  });
}

export function formatCurrencyPrice(
  usdAmount: string | number | null | undefined
): string {
  if (usdAmount === null || usdAmount === undefined) return "";
  const numeric = typeof usdAmount === "string" ? parseFloat(usdAmount) : usdAmount;
  if (Number.isNaN(numeric)) return "";
  return `$${numeric.toFixed(2)}`;
}

/** Shared USD price formatter hook. */
export function useFormattedPrice() {
  return useCallback(
    (usdAmount: string | number | null | undefined) => formatCurrencyPrice(usdAmount),
    []
  );
}

function bannerMatchesCategory(
  bannerCategorySlug: string | undefined,
  productCategorySlug: string | undefined,
  categories: CategoryTree[]
): boolean {
  if (!bannerCategorySlug) return true;
  if (!productCategorySlug) return false;
  if (bannerCategorySlug === productCategorySlug) return true;

  for (const cat of categories) {
    if (cat.slug === bannerCategorySlug) {
      return (cat.children as unknown as CategoryTree[]).some(
        (child) => child.slug === productCategorySlug
      );
    }
  }
  return false;
}

/** Computes effective discounted price + strikethrough original price from active Hero Banners. */
export function useSalePrice(
  basePrice: string | number | null | undefined,
  compareAtPrice: string | number | null | undefined,
  categorySlug: string | undefined
) {
  const { data: storefrontData } = useStorefrontHome();
  const { data: categoryTree } = useCategoryTree();
  const activeBanners = useActiveBanners(storefrontData?.banners ?? []);

  return useMemo(() => {
    const numeric =
      basePrice === null || basePrice === undefined
        ? NaN
        : typeof basePrice === "string"
          ? parseFloat(basePrice)
          : basePrice;

    if (Number.isNaN(numeric)) {
      return {
        finalPrice: "",
        originalPrice: "",
        discountPercent: 0,
      };
    }

    const categories = (categoryTree ?? []) as unknown as CategoryTree[];
    let bestDiscount = 0;
    for (const banner of activeBanners) {
      const pct = banner.discount_percent ? parseFloat(banner.discount_percent) : 0;
      if (pct > bestDiscount && bannerMatchesCategory(banner.category_slug, categorySlug, categories)) {
        bestDiscount = pct;
      }
    }

    if (bestDiscount > 0) {
      const discounted = numeric * ((100 - bestDiscount) / 100);
      return {
        finalPrice: formatCurrencyPrice(discounted),
        originalPrice: formatCurrencyPrice(numeric),
        discountPercent: Math.round(bestDiscount),
      };
    }

    return {
      finalPrice: formatCurrencyPrice(numeric),
      originalPrice: compareAtPrice ? formatCurrencyPrice(compareAtPrice) : "",
      discountPercent: 0,
    };
  }, [activeBanners, basePrice, categorySlug, categoryTree, compareAtPrice]);
}
