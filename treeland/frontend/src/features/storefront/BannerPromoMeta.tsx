"use client";

import { Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import { CountdownTimer } from "./CountdownTimer";
import type { Banner } from "./useStorefront";

interface BannerPromoMetaProps {
  banner: Banner;
}

/** Shared sale discount, category/all scope, and flash-sale countdown badges. */
export function BannerPromoMeta({ banner }: BannerPromoMetaProps) {
  const discount = banner.discount_percent ? parseFloat(banner.discount_percent) : 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {discount > 0 && (
        <Badge className="gap-1.5 bg-accent text-accent-foreground">
          <Tag className="h-3 w-3" />
          {Math.round(discount)}% OFF
        </Badge>
      )}
      <Badge variant="outline" className="text-xs">
        {banner.category_name ? `${banner.category_name} Only` : "All Products"}
      </Badge>
      {banner.ends_at && <CountdownTimer endsAt={banner.ends_at} />}
    </div>
  );
}
