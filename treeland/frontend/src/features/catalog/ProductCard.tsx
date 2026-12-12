"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { StockBadge } from "./StockBadge";
import type { ProductList } from "./types";

interface ProductCardProps {
  product: ProductList;
}

export function ProductCard({ product }: ProductCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants[0]?.id ?? ""
  );

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const activeImage =
    product.media.find(
      (m) => m.media_type === "image" && m.variant === activeVariant?.id
    ) ?? product.media.find((m) => m.media_type === "image");

  return (
    <Card className="group overflow-hidden border bg-card transition-shadow hover:shadow-md">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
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
        </div>
      </Link>

      <CardContent className="space-y-2.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground">{product.category_name}</p>
            <Link
              href={`/products/${product.slug}`}
              className="font-serif text-lg font-medium text-primary hover:underline"
            >
              {product.title}
            </Link>
          </div>
          {activeVariant && (
            <StockBadge
              stockQty={activeVariant.stock_qty ?? 0}
              isPreorder={activeVariant.is_preorder ?? false}
            />
          )}
        </div>

        {activeVariant && (
          <div className="flex items-baseline gap-2">
            <span className="font-medium text-foreground">${activeVariant.price}</span>
            {activeVariant.compare_at_price && (
              <span className="text-xs text-muted-foreground line-through">
                ${activeVariant.compare_at_price}
              </span>
            )}
          </div>
        )}

        {product.variants.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            {product.variants.map((variant) => (
              <Button
                key={variant.id}
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Select ${variant.pot_color} ${variant.size}`}
                onClick={() => setSelectedVariantId(variant.id)}
                className={`h-6 w-6 rounded-full p-0 ${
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