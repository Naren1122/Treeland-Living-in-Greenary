"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/api-client";
import { useAppStore } from "@/lib/store";

import { useNewsletterSubscribe } from "./useNotifications";

const newsletterSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

type NewsletterFormValues = z.infer<typeof newsletterSchema>;

export function NewsletterForm() {
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const setSubscribedCoupon = useAppStore((s) => s.setSubscribedCoupon);
  const subscribe = useNewsletterSubscribe();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewsletterFormValues>({
    resolver: zodResolver(newsletterSchema),
  });

  const onSubmit = (values: NewsletterFormValues) => {
    subscribe.mutate(
      { email: values.email },
      {
        onSuccess: (res) => {
          setCouponCode(res.coupon_code);
          setSubscribedCoupon(res.coupon_code, res.email);
          toast.success(res.message);
          reset();
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Subscription failed. Please try again."));
        },
      }
    );
  };

  return (
    <div className="space-y-2">
      <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2">
        <Input
          type="email"
          placeholder="you@example.com"
          aria-label="Newsletter email"
          className="border-white/25 bg-white/10 text-primary-foreground placeholder:text-primary-foreground/60 focus-visible:ring-white/40"
          {...register("email")}
        />
        <Button type="submit" variant="secondary" disabled={subscribe.isPending}>
          {subscribe.isPending ? "Joining..." : "Join"}
        </Button>
      </form>
      {errors.email && (
        <p className="text-xs text-red-200">{errors.email.message}</p>
      )}
      {couponCode && (
        <p className="text-xs text-primary-foreground/90">
          Your 10% off code:{" "}
          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-semibold">
            {couponCode}
          </span>
        </p>
      )}
    </div>
  );
}
