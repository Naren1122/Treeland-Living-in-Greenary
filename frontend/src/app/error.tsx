"use client";

import { useEffect } from "react";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageContainer size="centered">
      <EmptyState
        title="Something went wrong"
        description="We couldn't load this page right now. Please try again."
        action={
          <Button onClick={reset} className="rounded-full">
            Try Again
          </Button>
        }
      />
    </PageContainer>
  );
}
