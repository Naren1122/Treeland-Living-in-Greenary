"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { PaginationBar } from "@/components/layout/PaginationBar";
import { RevealOnScroll } from "@/components/layout/RevealOnScroll";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterSidebar } from "@/features/catalog/FilterSidebar";
import { ProductCard } from "@/features/catalog/ProductCard";
import type { ProductFilters } from "@/features/catalog/types";
import { useProducts } from "@/features/catalog/useProducts";

const PAGE_SIZE = 12;

const SORT_LABELS: Record<string, string> = {
  "-created_at": "Newest",
  variants__price: "Price: Low to High",
  "-variants__price": "Price: High to Low",
};

export function CollectionView({ slug }: { slug: string }) {
  const initialCategory = slug === "all" ? undefined : slug;
  const [filters, setFilters] = useState<ProductFilters>({
    category: initialCategory,
    ordering: "-created_at",
    page: 1,
    page_size: PAGE_SIZE,
  });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data, isPending } = useProducts(filters);
  const products = data
    ? Array.from(new Map(data.results.map((p) => [p.id, p])).values())
    : [];
  const handleFilterChange = (next: ProductFilters) =>
    setFilters({ ...next, page: 1, page_size: PAGE_SIZE });
  const resetFilters = () =>
    setFilters({
      category: initialCategory,
      ordering: "-created_at",
      page: 1,
      page_size: PAGE_SIZE,
    });

  return (
    <PageContainer className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
            <SheetTrigger
              render={
                <Button variant="outline" className="bg-card lg:hidden">
                  <SlidersHorizontal className="mr-2 h-4 w-4" />
                  Filters
                </Button>
              }
            />
            <SheetContent side="left" className="w-[85vw] max-w-xs p-0">
              <SheetHeader className="border-b px-4 py-4">
                <SheetTitle className="font-serif text-xl">Filters</SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto p-4">
                <FilterSidebar
                  filters={filters}
                  onChange={handleFilterChange}
                  onReset={resetFilters}
                  embedded
                />
              </div>
              <SheetFooter className="flex-row gap-2 border-t p-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={resetFilters}
                >
                  Reset
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => setFiltersOpen(false)}
                >
                  Apply
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>

        <Select
          value={filters.ordering ?? "-created_at"}
          onValueChange={(ordering) =>
            setFilters({
              ...filters,
              ordering: ordering ?? "-created_at",
              page: 1,
            })
          }
        >
          <SelectTrigger className="w-44 bg-card sm:w-48">
            <SelectValue>{SORT_LABELS[filters.ordering ?? "-created_at"]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="-created_at">Newest</SelectItem>
            <SelectItem value="variants__price">Price: Low to High</SelectItem>
            <SelectItem value="-variants__price">Price: High to Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <FilterSidebar
            filters={filters}
            onChange={handleFilterChange}
            onReset={resetFilters}
          />
        </aside>

        <div className="space-y-6">
          {isPending ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] w-full rounded-lg" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              title="No plants match your filters"
              description="Try adjusting your light level, pot size, or price range."
              action={
                <Button variant="outline" onClick={resetFilters}>
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
              {products.map((product, index) => (
                <RevealOnScroll key={product.id} delayMs={(index % 3) * 100}>
                  <ProductCard product={product} />
                </RevealOnScroll>
              ))}
            </div>
          )}

          <PaginationBar
            page={filters.page ?? 1}
            totalCount={data?.count ?? 0}
            pageSize={PAGE_SIZE}
            onPageChange={(nextPage) => {
              setFilters((prev) => ({ ...prev, page: nextPage }));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </div>
    </PageContainer>
  );
}
