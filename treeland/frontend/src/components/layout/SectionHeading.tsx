import type * as React from "react";
import { cn } from "cn";

import { Separator } from "@/components/ui/separator";

interface SectionHeadingProps {
  title: string;
  meta?: React.ReactNode;
  className?: string;
  withSeparator?: boolean;
}

/**
 * Responsive section heading with optional right-aligned metadata or action slot.
 */
export function SectionHeading({
  title,
  meta,
  className,
  withSeparator = true,
}: SectionHeadingProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {withSeparator && <Separator />}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="font-serif text-2xl font-semibold text-primary sm:text-3xl">
          {title}
        </h2>
        {meta && <div className="text-sm font-medium text-muted-foreground">{meta}</div>}
      </div>
    </div>
  );
}
