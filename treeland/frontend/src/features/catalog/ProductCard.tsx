"use client";

import { Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToggleWishlist, useWishlist } from "@/features/cart/useCart";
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
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants[0]?.id ?? ""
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

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const activeImage =
    product.media.find(
      (m) => m.media_type === "image" && m.variant === activeVariant?.id
    ) ?? product.media.find((m) => m.media_type === "image");

  return (
    <Card className="group overflow-hidden border bg-card transition-shadow hover:shadow-md">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          {activeImage ? (
            <Image
              src={activeImage.url}
              alt={activeImage.alt_text || product.title}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No image
            </div>
          )}
        </Link>
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          disabled={toggleWishlist.isPending}
          onClick={handleToggleWishlist}
          className="absolute top-2 right-2 h-7 w-7 rounded-full bg-background/85 backdrop-blur hover:bg-background sm:top-2.5 sm:right-2.5 sm:h-8 sm:w-8"
        >
          <Heart
            className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
              isWishlisted ? "fill-destructive text-destructive" : "text-foreground"
            }`}
          />
        </Button>
      </div>

      <CardContent className="space-y-1.5 p-2.5 sm:space-y-2.5 sm:p-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
              {product.category_name}
            </p>
            {activeVariant && (
              <StockBadge
                stockQty={activeVariant.stock_qty ?? 0}
                isPreorder={activeVariant.is_preorder ?? false}
              />
            )}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-1 font-serif text-sm font-medium text-primary hover:underline sm:text-lg"
          >
            {product.title}
          </Link>
        </div>

        {activeVariant && (
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="text-sm font-medium text-foreground sm:text-base">
              ${activeVariant.price}
            </span>
            {activeVariant.compare_at_price && (
              <span className="text-[11px] text-muted-foreground line-through sm:text-xs">
                ${activeVariant.compare_at_price}
              </span>
            )}
          </div>
        )}

        {product.variants.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 sm:pt-1">
            {product.variants.map((variant) => (
              <Button
                key={variant.id}
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Select ${variant.pot_color} ${variant.size}`}
                onClick={() => setSelectedVariantId(variant.id)}
                className={`h-5 w-5 rounded-full p-0 sm:h-6 sm:w-6 ${
                  variant.id === activeVariant?.id ? "ring-2 ring-primary ring-offset-1" : ""
                }`}
                style={{ backgroundColor: variant.pot_color_hex ?? "#1E3A2F" }}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}