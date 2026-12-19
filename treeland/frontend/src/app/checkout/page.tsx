import { Suspense } from "react";

import { PageContainer } from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckoutView } from "@/features/checkout/CheckoutView";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <PageContainer size="narrow" className="space-y-6">
          <Skeleton className="h-16 w-full rounded-lg" />
          <div className="grid gap-6 md:grid-cols-[1fr_360px]">
            <Skeleton className="h-96 rounded-lg" />
            <Skeleton className="h-64 rounded-lg" />
          </div>
        </PageContainer>
      }
    >
      <CheckoutView />
    </Suspense>
  );
}
