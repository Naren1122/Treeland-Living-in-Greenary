"use client";

import { Tag, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";

import { useApplyCoupon, useRemoveCoupon } from "./useCart";

interface CouponInputProps {
  appliedCode: string | null;
}

export function CouponInput({ appliedCode }: CouponInputProps) {
  const [code, setCode] = useState("");
  const applyCoupon = useApplyCoupon();
  const removeCoupon = useRemoveCoupon();

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    applyCoupon.mutate(code.trim(), {
      onSuccess: () => {
        toast.success("Coupon applied!");
        setCode("");
      },
      onError: (err) => {
        const msg =
          err instanceof ApiError &&
          err.data &&
          typeof err.data === "object" &&
          "code" in err.data
            ? String((err.data as { code: unknown }).code)
            : "Invalid or expired coupon code.";
        toast.error(msg);
      },
    });
  };

  if (appliedCode) {
    return (
      <div className="flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2 text-sm">
        <div className="flex items-center gap-2">
          <Tag className="h-4 w-4 text-primary" />
          <span>Promo applied:</span>
          <Badge variant="secondary">{appliedCode}</Badge>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Remove coupon"
          disabled={removeCoupon.isPending}
          onClick={() =>
            removeCoupon.mutate(undefined, {
              onSuccess: () => toast.success("Coupon removed"),
            })
          }
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleApply} className="flex items-center gap-2">
      <Input
        placeholder="Promo code (e.g. SAVE25)"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="flex-1"
      />
      <Button
        type="submit"
        variant="outline"
        size="sm"
        disabled={applyCoupon.isPending || !code.trim()}
      >
        {applyCoupon.isPending ? "Applying..." : "Apply"}
      </Button>
    </form>
  );
}
