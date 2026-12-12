"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { PageContainer } from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { AddressBook } from "@/features/auth/AddressBook";
import { useMe } from "@/features/auth/useAuth";
import { useAppStore } from "@/lib/store";

export default function AccountPage() {
  const router = useRouter();
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const accessToken = useAppStore((s) => s.accessToken);
  const { isLoading } = useMe();

  useEffect(() => {
    if (hasHydrated && !accessToken) {
      router.replace("/login");
    }
  }, [hasHydrated, accessToken, router]);

  if (!hasHydrated || !accessToken || isLoading) {
    return (
      <PageContainer size="narrow">
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-72 w-full rounded-lg" />
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer size="narrow">
      <AddressBook />
    </PageContainer>
  );
}
