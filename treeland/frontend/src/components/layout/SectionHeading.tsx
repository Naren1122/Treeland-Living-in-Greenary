import type * as React from "react";
import { cn } from "cn";

import { Separator } from "@/components/ui/separator";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  meta?: React.ReactNode;
  className?: string;
  withSeparator?: boolean;
}

/**
 * Responsive section heading with optional subtitle and right-aligned metadata or action slot.
 */
export function SectionHeading({
  title,
  subtitle,
  meta,
  className,
  withSeparator = true,
}: SectionHeadingProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {withSeparator && <Separator />}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
        {meta && <div className="text-sm font-medium text-muted-foreground">{meta}</div>}
      </div>
    </div>
  );
}
