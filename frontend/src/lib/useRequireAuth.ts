"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { useAppStore } from "@/lib/store";

export function useRequireAuth(redirectMessage?: string) {
  const router = useRouter();
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const accessToken = useAppStore((s) => s.accessToken);

  useEffect(() => {
    if (hasHydrated && !accessToken) {
      if (redirectMessage) {
        toast.info(redirectMessage);
      }
      router.replace("/login");
    }
  }, [hasHydrated, accessToken, router, redirectMessage]);

  return hasHydrated && Boolean(accessToken);
}
