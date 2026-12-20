"use client";

import { Badge } from "@/components/ui/badge";

export function CurrencySwitcher() {
  return (
    <Badge
      variant="outline"
      className="border-white/25 bg-transparent text-xs text-primary-foreground"
    >
      USD ($)
    </Badge>
  );
}
