"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ModelViewer3D } from "@/features/catalog/ModelViewer3D";
import { ReviewList } from "@/features/catalog/ReviewList";
import { StockBadge } from "@/features/catalog/StockBadge";
import { useProduct } from "@/features/catalog/useProducts";

export function ProductDetailView({ slug }: { slug: string }) {
  const { data: product, isPending } = useProduct(slug);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [show3D, setShow3D] = useState(false);

  if (isPending) {
    return (
      <PageContainer size="product">
        <div className="grid gap-8 md:grid-cols-2">
          <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          <div className="space-y-4">
            <Skeleton className="h-6 w-40 rounded-md" />
            <Skeleton className="h-10 w-3/4 rounded-md" />
            <Skeleton className="h-24 w-full rounded-md" />
            <Skeleton className="h-32 w-full rounded-md" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (!product) {
    return (
      <PageContainer size="product">
        <EmptyState
          title="Product not found"
          description="This plant may have been moved or is no longer available."
          action={
            <Button variant="outline" nativeButton={false} render={<Link href="/collections/all" />}>
              Browse All Plants
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const images = product.media.filter((m) => m.media_type === "image");
  const model3d = product.media.find((m) => m.media_type === "model_3d");
  const activeImage =
    images.find((m) => m.variant === activeVariant?.id) ?? images[0];

  return (
    <PageContainer size="product" className="space-y-12">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          {show3D && model3d ? (
            <ModelViewer3D src={model3d.url} alt={product.title} />
          ) : (
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border bg-muted">
              {activeImage && (
                <Image
                  src={activeImage.url}
                  alt={activeImage.alt_text || product.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              )}
            </div>
          )}

          {model3d && (
            <Button variant="outline" className="w-full" onClick={() => setShow3D(!show3D)}>
              {show3D ? "View Photo" : "View in 3D"}
            </Button>
          )}
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{product.category_name}</Badge>
            {product.pet_friendly && <Badge variant="secondary">Pet Friendly</Badge>}
            {activeVariant && (
              <StockBadge
                stockQty={activeVariant.stock_qty ?? 0}
                isPreorder={activeVariant.is_preorder ?? false}
              />
            )}
          </div>

          <h1 className="font-serif text-3xl font-semibold text-primary sm:text-4xl">
            {product.title}
          </h1>

          {activeVariant && (
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-semibold">${activeVariant.price}</span>
              {activeVariant.compare_at_price && (
                <span className="text-sm text-muted-foreground line-through">
                  ${activeVariant.compare_at_price}
                </span>
              )}
            </div>
          )}

          <p className="text-sm text-muted-foreground sm:text-base">{product.description}</p>

          <div className="space-y-2">
            <p className="text-sm font-medium">
              Pot & Size: {activeVariant?.pot_color} ({activeVariant?.size})
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => (
                <Button
                  key={variant.id}
                  type="button"
                  variant={variant.id === activeVariant?.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedVariantId(variant.id)}
                >
                  <span
                    className="mr-2 inline-block h-3 w-3 rounded-full border"
                    style={{ backgroundColor: variant.pot_color_hex }}
                  />
                  {variant.pot_color} · {variant.size}
                </Button>
              ))}
            </div>
          </div>

          {product.care_guide && (
            <Card className="bg-muted/40 shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-primary">Care Guide</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {product.care_guide}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ReviewList
        slug={product.slug}
        reviews={product.reviews}
        avgRating={product.avg_rating}
        reviewCount={product.review_count}
      />
    </PageContainer>
  );
}
