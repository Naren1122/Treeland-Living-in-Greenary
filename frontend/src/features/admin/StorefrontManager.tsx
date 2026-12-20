"use client";

import { BannerManager } from "./BannerManager";
import { LookbookManager } from "./LookbookManager";

export function StorefrontManager() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <BannerManager />
      <LookbookManager />
    </div>
  );
}
