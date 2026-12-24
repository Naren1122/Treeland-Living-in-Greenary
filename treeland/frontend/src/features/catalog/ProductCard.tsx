"use client";

import { Heart, Leaf } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { CardHoverOverlay } from "@/components/layout/CardHoverOverlay";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToggleWishlist, useWishlist } from "@/features/cart/useCart";
import { useSalePrice } from "@/features/storefront/useStorefront";
import { useAppStore } from "@/lib/store";

import { StockBadge } from "./StockBadge";
import type { ProductList } from "./types";

interface ProductCardProps {
  product: ProductList;
}

export function ProductCard({ product }: ProductCardProps) {
  const router = useRouter();
  const accessToken = useAppStore((s) => s.accessToken);
  const { data: wishlist } = useWishlist();
  const toggleWishlist = useToggleWishlist();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const activeVariant = product.variants[0];
  const { finalPrice, originalPrice, discountPercent } = useSalePrice(
    activeVariant?.price,
    activeVariant?.compare_at_price,
    product.category_slug
  );

  const isWishlisted = Boolean(
    wishlist?.results.some((item) => item.product.id === product.id)
  );

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!accessToken) {
      toast.info("Sign in to save plants to your wishlist");
      router.push("/login");
      return;
    }
    toggleWishlist.mutate(product.id, {
      onSuccess: (res) => {
        toast.success(res.wishlisted ? "Saved to wishlist" : "Removed from wishlist");
      },
    });
  };

  const productImages = product.media.filter((m) => m.media_type === "image");
  const activeImage =
    productImages.find((m) => m.variant === activeVariant?.id) ?? productImages[0];
  const hoverImage = productImages.find((m) => m.id !== activeImage?.id);

  return (
    <Card className="group relative aspect-[3/4] w-full gap-0 overflow-hidden rounded-lg border-border bg-muted py-0 transition-shadow duration-300 hover:shadow-md">
      <Link href={`/products/${product.slug}`} className="relative block h-full w-full">
        {activeImage && failedUrl !== activeImage.url ? (
          <>
            <Image
              src={activeImage.url}
              alt={activeImage.alt_text || product.title}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              onError={() => setFailedUrl(activeImage.url)}
              className={`object-cover transition-all duration-700 ${
                hoverImage ? "group-hover:opacity-0" : "group-hover:scale-105"
              }`}
            />
            {hoverImage && (
              <Image
                src={hoverImage.url}
                alt={hoverImage.alt_text || product.title}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-muted p-4 text-center text-muted-foreground">
            <Leaf className="h-7 w-7 text-secondary/70" />
            <span className="font-serif text-sm text-primary/80">{product.title}</span>
          </div>
        )}

        {/* Top-left stock badge */}
        {activeVariant && (
          <div className="absolute top-2.5 left-2.5 z-10 transition-opacity duration-300 group-hover:opacity-0">
            <StockBadge
              stockQty={activeVariant.stock_qty ?? 0}
              isPreorder={activeVariant.is_preorder ?? false}
            />
          </div>
        )}

        {/* Subtle bottom-half gradient + default white text (fades out on hover) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 via-black/30 to-transparent transition-opacity duration-300 group-hover:opacity-0" />
        <div className="absolute inset-x-0 bottom-0 z-10 space-y-1 p-3.5 text-white transition-opacity duration-300 group-hover:opacity-0 sm:p-4">
          <p className="truncate text-[10px] font-semibold tracking-widest text-white/80 uppercase">
            {product.category_name}
          </p>
          <h3 className="line-clamp-1 font-serif text-lg leading-snug font-semibold sm:text-xl">
            {product.title}
          </h3>
          {activeVariant && (
            <div className="flex items-baseline justify-between gap-2 pt-0.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-semibold sm:text-base">{finalPrice}</span>
                {originalPrice && (
                  <span className="text-xs text-white/70 line-through">
                    {originalPrice}
                  </span>
                )}
                {discountPercent > 0 && (
                  <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-foreground">
                    -{discountPercent}%
                  </span>
                )}
              </div>
              <span className="text-[11px] capitalize text-white/80">
                {activeVariant.size}
              </span>
            </div>
          )}
        </div>

        <CardHoverOverlay
          title={product.title}
          subtitle={activeVariant ? finalPrice : undefined}
          ctaLabel="View Details"
        />
      </Link>

      <Button
        type="button"
        variant="secondary"
        size="icon-sm"
        aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        disabled={toggleWishlist.isPending}
        onClick={handleToggleWishlist}
        className="absolute top-2.5 right-2.5 z-30 h-8 w-8 rounded-full border border-border/70 bg-card/95 hover:bg-card"
      >
        <Heart
          className={`h-4 w-4 ${
            isWishlisted ? "fill-destructive text-destructive" : "text-foreground"
          }`}
        />
      </Button>
    </Card>
  );
}