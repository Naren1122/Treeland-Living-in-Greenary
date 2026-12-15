"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { Skeleton } from "@/components/ui/skeleton";
import { AddressBook } from "@/features/auth/AddressBook";
import { useMe } from "@/features/auth/useAuth";
import { useWishlist } from "@/features/cart/useCart";
import { ProductCard } from "@/features/catalog/ProductCard";
import { useAppStore } from "@/lib/store";

export default function AccountPage() {
  const router = useRouter();
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const accessToken = useAppStore((s) => s.accessToken);
  const { isLoading } = useMe();
  const { data: wishlist, isPending: wishlistLoading } = useWishlist();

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
      </section>
    </PageContainer>
  );
}
