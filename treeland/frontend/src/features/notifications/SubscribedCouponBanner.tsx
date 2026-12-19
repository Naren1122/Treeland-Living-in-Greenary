"use client";

import { Sparkles } from "lucide-react";

import { useAppStore } from "@/lib/store";

import { useNewsletterStatus } from "./useNotifications";

/**
 * Displays the subscriber welcome coupon reminder near Add to Cart, Buy Now, and Cart Drawer.
 * Verified against the backend NewsletterSubscriber table for authenticated users.
 */
export function SubscribedCouponBanner() {
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const accessToken = useAppStore((s) => s.accessToken);
  const subscribedCouponCode = useAppStore((s) => s.subscribedCouponCode);
  const subscribedEmail = useAppStore((s) => s.subscribedEmail);

  const isAuthenticated = Boolean(hasHydrated && accessToken);
  const { data: statusData } = useNewsletterStatus(isAuthenticated);

  if (!hasHydrated) return null;

  const couponCode = isAuthenticated
    ? statusData?.is_subscribed
      ? statusData.coupon_code
      : null
    : subscribedCouponCode && subscribedEmail
      ? subscribedCouponCode
      : null;

  if (!couponCode) return null;

  return (
    <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-primary">
      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
      <p className="leading-relaxed">
        You are a subscribed user, so you got a{" "}
        <span className="font-semibold">10% discount</span>! Claim it in cart using
        coupon{" "}
        <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono font-semibold">
          {couponCode}
        </span>
        .
      </p>
    </div>
  );
}
