import Link from "next/link";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageContainer size="centered">
      <EmptyState
        title="Page not found"
        description="The botanical page you're looking for doesn't exist or has moved."
        action={
          <Button
            className="rounded-full"
            nativeButton={false}
            render={<Link href="/" />}
          >
            Back to Home
          </Button>
        }
      />
    </PageContainer>
  );
}
