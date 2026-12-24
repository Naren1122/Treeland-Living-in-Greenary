"use client";

import Link from "next/link";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/useAuth";
import { useRequireAuth } from "@/lib/useRequireAuth";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const isAuthReady = useRequireAuth();
  const { data: user, isLoading } = useMe();

  if (!isAuthReady || isLoading) {
    return (
      <PageContainer className="space-y-6">
        <Skeleton className="h-16 w-full rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24 rounded-lg" />
          <Skeleton className="h-24 rounded-lg" />
          <Skeleton className="h-24 rounded-lg" />
        </div>
        <Skeleton className="h-72 w-full rounded-lg" />
      </PageContainer>
    );
  }

  if (!user?.is_staff) {
    return (
      <PageContainer size="centered">
        <EmptyState
          title="Admin Access Required"
          description="Your account does not have staff permissions to view the Treeland Admin Panel."
          action={
            <Button variant="outline" nativeButton={false} render={<Link href="/collections/all" />}>
              Back to Store
            </Button>
          }
        />
      </PageContainer>
    );
  }

  return <>{children}</>;
}
