import { Leaf } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CardHoverOverlay } from "@/components/layout/CardHoverOverlay";
import { Card } from "@/components/ui/card";
import type { CategoryTree } from "@/features/catalog/types";

interface CategoryCardProps {
  category: CategoryTree;
  imageSrc: string;
}

export function CategoryCard({ category, imageSrc }: CategoryCardProps) {
  const childCategories =
    (category.children as unknown as CategoryTree[] | undefined) ?? [];

  return (
    <Link href={`/collections/${category.slug}`} className="group block">
      <Card className="relative aspect-[4/3] w-full gap-0 overflow-hidden rounded-lg border-border bg-muted py-0 transition-shadow duration-300 group-hover:shadow-md">
        <Image
          src={imageSrc}
          alt={category.name}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover object-bottom transition-transform duration-700 group-hover:scale-105"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 via-black/30 to-transparent transition-opacity duration-300 group-hover:opacity-0" />
        <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-5 text-white transition-opacity duration-300 group-hover:opacity-0 sm:p-6">
          <div className="space-y-1">
            <h3 className="font-serif text-2xl font-semibold sm:text-3xl">
              {category.name}
            </h3>
            <p className="line-clamp-1 text-xs text-white/85 sm:text-sm">
              {childCategories.length > 0
                ? childCategories.map((c) => c.name).join(" · ")
                : "Curated botanical specimens and vessels."}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/95 text-primary shadow-xs">
            <Leaf className="h-4 w-4" />
          </div>
        </div>

        <CardHoverOverlay
          title={category.name}
          ctaLabel="Explore Collection"
          titleSize="lg"
        />
      </Card>
    </Link>
  );
}
