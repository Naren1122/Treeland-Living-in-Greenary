"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { PaginationBar } from "@/components/layout/PaginationBar";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { Skeleton } from "@/components/ui/skeleton";
import { AddressBook } from "@/features/auth/AddressBook";
import { useMe } from "@/features/auth/useAuth";
import { useWishlist } from "@/features/cart/useCart";
import { ProductCard } from "@/features/catalog/ProductCard";
import { OrderHistory } from "@/features/orders/OrderHistory";
import { useAppStore } from "@/lib/store";

const WISHLIST_PAGE_SIZE = 3;

export default function AccountPage() {
  const router = useRouter();
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const accessToken = useAppStore((s) => s.accessToken);
  const { isLoading } = useMe();
  const [wishlistPage, setWishlistPage] = useState(1);
  const { data: wishlist, isPending: wishlistLoading } = useWishlist({
    page: wishlistPage,
    pageSize: WISHLIST_PAGE_SIZE,
  });

  useEffect(() => {
    if (hasHydrated && !accessToken) {
      router.replace("/login");
    }
  }, [hasHydrated, accessToken, router]);

  if (!hasHydrated || !accessToken || isLoading) {
    return (
      <PageContainer size="narrow" className="space-y-8">
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-72 w-full rounded-lg" />
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer size="narrow" className="space-y-10">
      <AddressBook />

      <OrderHistory />

      <section className="space-y-6">
        <SectionHeading
          title={`Saved Wishlist (${wishlist?.count ?? 0})`}
          withSeparator
        />
        {wishlistLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          </div>
        ) : !wishlist || wishlist.results.length === 0 ? (
          <EmptyState
            title="Your wishlist is empty"
            description="Tap the heart icon on any plant to save it here."
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
            {wishlist.results.map((item) => (
              <ProductCard key={item.id} product={item.product} />
            ))}
          </div>
        )}
        <PaginationBar
          page={wishlistPage}
          totalCount={wishlist?.count ?? 0}
          pageSize={WISHLIST_PAGE_SIZE}
          onPageChange={setWishlistPage}
        />
      </section>
    </PageContainer>
  );
}
