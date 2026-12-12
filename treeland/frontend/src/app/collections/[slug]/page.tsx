import { Suspense } from "react";

import { PageContainer } from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { CollectionView } from "@/features/catalog/CollectionView";

async function CollectionLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CollectionView slug={slug} />;
}

export default function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PageContainer className="space-y-6">
          <Skeleton className="h-16 w-full rounded-lg" />
          <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
            <Skeleton className="hidden h-72 rounded-lg lg:block" />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] w-full rounded-lg" />
              ))}
            </div>
          </div>
        </PageContainer>
      }
    >
      <CollectionLoader params={params} />
    </Suspense>
  );
}
