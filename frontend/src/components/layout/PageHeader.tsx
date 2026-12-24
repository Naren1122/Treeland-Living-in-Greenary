import type * as React from "react";
import { cn } from "cn";

import { Separator } from "@/components/ui/separator";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  titleClassName?: string;
}

/**
 * Responsive page header that stacks vertically on mobile and aligns horizontally on wider screens.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
  titleClassName,
}: PageHeaderProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1
            className={cn(
              "font-serif text-3xl font-semibold tracking-tight text-primary sm:text-4xl",
              titleClassName
            )}
          >
            {title}
          </h1>
          {description && (
            <p className="truncate text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>
        )}
      </div>
      <Separator />
    </div>
  );
}
