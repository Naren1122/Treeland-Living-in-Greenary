import type * as React from "react";
import { cn } from "cn";

import { Card, CardContent } from "@/components/ui/card";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

/**
 * Standardized empty/not-found state wrapped in a shadcn Card.
 */
export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <Card className={cn("w-full border-dashed", className)}>
      <CardContent className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
        <p className="font-serif text-xl font-medium text-primary">{title}</p>
        {description && (
          <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
        )}
        {action && <div className="mt-2">{action}</div>}
      </CardContent>
    </Card>
  );
}
