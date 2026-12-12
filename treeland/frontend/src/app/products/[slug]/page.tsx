import { Suspense } from "react";

import { PageContainer } from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductDetailView } from "@/features/catalog/ProductDetailView";

async function ProductLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ProductDetailView slug={slug} />;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PageContainer size="product">
          <div className="grid gap-8 md:grid-cols-2">
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
            <div className="space-y-4">
              <Skeleton className="h-6 w-40 rounded-md" />
              <Skeleton className="h-10 w-3/4 rounded-md" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          </div>
        </PageContainer>
      }
    >
      <ProductLoader params={params} />
    </Suspense>
  );
}
