"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Tag, Truck, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/layout/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { Address } from "@/features/auth/types";
import { useAddresses, useMe } from "@/features/auth/useAuth";
import { CouponInput } from "@/features/cart/CouponInput";
import { useCart } from "@/features/cart/useCart";
import { useProduct } from "@/features/catalog/useProducts";
import { SubscribedCouponBanner } from "@/features/notifications/SubscribedCouponBanner";
import { type Order, useCheckout, usePreviewCoupon } from "@/features/orders/useOrders";
import { formatCurrencyPrice, useSalePrice } from "@/features/storefront/useStorefront";
import { getApiErrorMessage } from "@/lib/api-client";
import { useRequireAuth } from "@/lib/useRequireAuth";

import { SavedAddressSelector } from "./SavedAddressSelector";

const checkoutSchema = z.object({
  email: z.string().email("Valid email is required"),
  shipping_full_name: z.string().min(2, "Full name is required"),
  shipping_phone: z.string().min(5, "Phone number is required"),
  shipping_street_line_1: z.string().min(3, "Street address is required"),
  shipping_street_line_2: z.string().optional(),
  shipping_city: z.string().min(2, "City is required"),
  shipping_state: z.string().min(2, "State / Province is required"),
  shipping_postal_code: z.string().min(2, "Postal code is required"),
  shipping_country: z.string().min(2, "Country is required"),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

export function CheckoutView() {
  const isAuthReady = useRequireAuth("Please sign in to complete checkout");
  const searchParams = useSearchParams();
  const buyNowSlug = searchParams.get("slug") ?? "";
  const buyNowVariantId = searchParams.get("variant") ?? "";
  const buyNowQty = Math.max(1, Number(searchParams.get("qty") ?? "1") || 1);
  const isBuyNow = Boolean(buyNowSlug && buyNowVariantId);

  const { data: cart, isPending: cartLoading } = useCart();
  const { data: buyNowProduct, isPending: productLoading } = useProduct(
    isBuyNow ? buyNowSlug : ""
  );
  const { data: me } = useMe();
  const { data: addresses } = useAddresses();
  const checkout = useCheckout();
  const previewCoupon = usePreviewCoupon();

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [appliedBuyNowCoupon, setAppliedBuyNowCoupon] = useState<{
    code: string;
    subtotal: number;
    discount: number;
    total: number;
  } | null>(null);

  const buyNowVariant = isBuyNow
    ? buyNowProduct?.variants.find((v) => v.id === buyNowVariantId)
    : undefined;

  const { finalPrice: buyNowSalePriceStr } = useSalePrice(
    buyNowVariant?.price,
    buyNowVariant?.compare_at_price,
    buyNowProduct?.category_slug
  );
  const buyNowUnitPrice = buyNowSalePriceStr
    ? parseFloat(buyNowSalePriceStr.replace("$", ""))
    : Number(buyNowVariant?.price ?? 0);

  const buyNowImage =
    buyNowProduct?.media.find(
      (m) => m.media_type === "image" && m.variant === buyNowVariant?.id
    )?.url ??
    buyNowProduct?.media.find((m) => m.media_type === "image")?.url ??
    "";

  const baseBuyNowSubtotal = buyNowUnitPrice * buyNowQty;

  const summary = isBuyNow
    ? buyNowProduct && buyNowVariant
      ? {
          items: [
            {
              id: buyNowVariant.id,
              product_title: buyNowProduct.title,
              pot_color: buyNowVariant.pot_color,
              size: buyNowVariant.size,
              quantity: buyNowQty,
              line_total: baseBuyNowSubtotal,
              image_url: buyNowImage,
            },
          ],
          subtotal: appliedBuyNowCoupon?.subtotal ?? baseBuyNowSubtotal,
          discount: appliedBuyNowCoupon?.discount ?? 0,
          coupon_code: appliedBuyNowCoupon?.code ?? "",
          total: appliedBuyNowCoupon?.total ?? baseBuyNowSubtotal,
        }
      : null
    : cart && cart.items.length > 0
      ? {
          items: cart.items.map((item) => ({
            id: item.id,
            product_title: item.product_title,
            pot_color: item.pot_color,
            size: item.size,
            quantity: item.quantity,
            line_total: Number(item.line_total),
            image_url: item.image_url,
          })),
          subtotal: Number(cart.subtotal),
          discount: Number(cart.discount),
          coupon_code: cart.coupon_code ?? "",
          total: Number(cart.total),
        }
      : null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      email: "",
      shipping_full_name: "",
      shipping_phone: "",
      shipping_street_line_1: "",
      shipping_street_line_2: "",
      shipping_city: "",
      shipping_state: "",
      shipping_postal_code: "",
      shipping_country: "Nepal",
    },
  });

  const applyAddressToForm = (addr: Address) => {
    setSelectedAddressId(addr.id);
    reset((prev) => ({
      ...prev,
      email: prev.email || me?.email || "",
      shipping_full_name: addr.full_name,
      shipping_phone: addr.phone,
      shipping_street_line_1: addr.street_line_1,
      shipping_street_line_2: addr.street_line_2 ?? "",
      shipping_city: addr.city,
      shipping_state: addr.state,
      shipping_postal_code: addr.postal_code,
      shipping_country: addr.country,
    }));
  };

  const defaultAddress =
    addresses?.results.find((a) => a.is_default) ?? addresses?.results[0];
  const activeAddressId = selectedAddressId ?? defaultAddress?.id ?? null;

  useEffect(() => {
    if (!me && !defaultAddress) return;

    reset((prev) => ({
      email: prev.email || me?.email || "",
      shipping_full_name:
        prev.shipping_full_name ||
        defaultAddress?.full_name ||
        `${me?.first_name ?? ""} ${me?.last_name ?? ""}`.trim(),
      shipping_phone: prev.shipping_phone || defaultAddress?.phone || "",
      shipping_street_line_1:
        prev.shipping_street_line_1 || defaultAddress?.street_line_1 || "",
      shipping_street_line_2:
        prev.shipping_street_line_2 || defaultAddress?.street_line_2 || "",
      shipping_city: prev.shipping_city || defaultAddress?.city || "",
      shipping_state: prev.shipping_state || defaultAddress?.state || "",
      shipping_postal_code:
        prev.shipping_postal_code || defaultAddress?.postal_code || "",
      shipping_country: prev.shipping_country || defaultAddress?.country || "Nepal",
    }));
  }, [me, defaultAddress, reset]);

  const handleApplyBuyNowCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code || !buyNowVariantId) return;

    previewCoupon.mutate(
      { code, variant_id: buyNowVariantId, quantity: buyNowQty },
      {
        onSuccess: (res) => {
          setAppliedBuyNowCoupon({
            code: res.code,
            subtotal: Number(res.subtotal),
            discount: Number(res.discount),
            total: Number(res.total),
          });
          setCouponInput("");
          toast.success(`Coupon ${res.code} applied!`);
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Invalid coupon code.", "code"));
        },
      }
    );
  };

  const onSubmit = (values: CheckoutValues) => {
    checkout.mutate(
      {
        ...values,
        shipping_street_line_2: values.shipping_street_line_2 ?? "",
        quantity: isBuyNow ? buyNowQty : 1,
        coupon_code: isBuyNow && appliedBuyNowCoupon ? appliedBuyNowCoupon.code : "",
        ...(isBuyNow ? { variant_id: buyNowVariantId } : {}),
      },
      {
        onSuccess: (order) => {
          toast.success(`Order ${order.order_number} confirmed!`);
          setConfirmedOrder(order);
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Could not complete checkout."));
        },
      }
    );
  };

  if (confirmedOrder) {
    return (
      <PageContainer size="narrow" className="space-y-6 py-8">
        <Card className="mx-auto max-w-xl rounded-2xl shadow-sm">
          <CardHeader className="text-center">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-primary" />
            <CardTitle className="font-serif text-3xl font-bold text-foreground">
              Order Confirmed!
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Order{" "}
              <span className="font-mono font-semibold text-foreground">
                {confirmedOrder.order_number}
              </span>{" "}
              · Cash on Delivery
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-2 rounded-xl border bg-muted/30 p-3.5">
              {confirmedOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span className="truncate">
                    {item.product_title} ({item.pot_color} · {item.size}) ×{" "}
                    {item.quantity}
                  </span>
                  <span className="font-medium">${item.line_total}</span>
                </div>
              ))}
            </div>
            <Separator />
            <div className="space-y-1">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>${confirmedOrder.subtotal}</span>
              </div>
              {Number(confirmedOrder.discount) > 0 && (
                <div className="flex justify-between text-primary">
                  <span>Discount ({confirmedOrder.coupon_code})</span>
                  <span>-${confirmedOrder.discount}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-foreground">
                <span>Total (Pay on Delivery)</span>
                <span>${confirmedOrder.total}</span>
              </div>
            </div>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Button
                className="flex-1 rounded-full"
                nativeButton={false}
                render={<Link href="/collections/all" />}
              >
                Continue Shopping
              </Button>
              {me && (
                <Button
                  variant="outline"
                  className="flex-1 rounded-full"
                  nativeButton={false}
                  render={<Link href="/account" />}
                >
                  View Order History
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  const isSummaryLoading = !isAuthReady || (isBuyNow ? productLoading : cartLoading);

  if (isSummaryLoading) {
    return (
      <PageContainer size="narrow" className="space-y-6 py-8">
        <Skeleton className="h-16 w-full rounded-lg" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 rounded-lg lg:col-span-7" />
          <Skeleton className="h-64 rounded-lg lg:col-span-5" />
        </div>
      </PageContainer>
    );
  }

  if (!summary) {
    return (
      <PageContainer size="centered">
        <EmptyState
          title={isBuyNow ? "Product unavailable" : "Your cart is empty"}
          description={
            isBuyNow
              ? "The selected item could not be found."
              : "Add some plants to your cart before checking out."
          }
          action={
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/collections/all" />}
            >
              Browse Plants
            </Button>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="narrow" className="space-y-6 py-6 sm:py-8">
      <PageHeader
        title="Checkout"
        description="Complete your shipping details for Cash on Delivery."
      />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <Card className="rounded-2xl shadow-xs lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-serif text-2xl font-bold text-foreground">
              Shipping Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <SavedAddressSelector
              addresses={addresses?.results ?? []}
              selectedId={activeAddressId}
              onSelect={applyAddressToForm}
            />

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {(addresses?.results.length ?? 0) === 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" {...register("email")} />
                      {errors.email && (
                        <p className="text-xs text-destructive">{errors.email.message}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="shipping_phone">Phone</Label>
                      <Input id="shipping_phone" {...register("shipping_phone")} />
                      {errors.shipping_phone && (
                        <p className="text-xs text-destructive">
                          {errors.shipping_phone.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="shipping_full_name">Full Name</Label>
                    <Input id="shipping_full_name" {...register("shipping_full_name")} />
                    {errors.shipping_full_name && (
                      <p className="text-xs text-destructive">
                        {errors.shipping_full_name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="shipping_street_line_1">Street Address</Label>
                    <Input
                      id="shipping_street_line_1"
                      {...register("shipping_street_line_1")}
                    />
                    {errors.shipping_street_line_1 && (
                      <p className="text-xs text-destructive">
                        {errors.shipping_street_line_1.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="shipping_street_line_2">
                      Apartment / Landmark (Optional)
                    </Label>
                    <Input
                      id="shipping_street_line_2"
                      {...register("shipping_street_line_2")}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="shipping_city">City</Label>
                      <Input id="shipping_city" {...register("shipping_city")} />
                      {errors.shipping_city && (
                        <p className="text-xs text-destructive">
                          {errors.shipping_city.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="shipping_state">State / Province</Label>
                      <Input id="shipping_state" {...register("shipping_state")} />
                      {errors.shipping_state && (
                        <p className="text-xs text-destructive">
                          {errors.shipping_state.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="shipping_postal_code">Postal Code</Label>
                      <Input
                        id="shipping_postal_code"
                        {...register("shipping_postal_code")}
                      />
                      {errors.shipping_postal_code && (
                        <p className="text-xs text-destructive">
                          {errors.shipping_postal_code.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="shipping_country">Country</Label>
                      <Input id="shipping_country" {...register("shipping_country")} />
                      {errors.shipping_country && (
                        <p className="text-xs text-destructive">
                          {errors.shipping_country.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <Separator />

              <div className="flex items-center justify-between rounded-xl border bg-muted/40 p-3 text-sm">
                <div className="flex items-center gap-2 font-medium">
                  <Truck className="h-4 w-4 text-primary" />
                  Payment Method
                </div>
                <Badge variant="secondary">Cash on Delivery</Badge>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full rounded-full"
                disabled={checkout.isPending}
              >
                {checkout.isPending
                  ? "Placing Order..."
                  : `Place Order (${formatCurrencyPrice(summary.total)})`}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit rounded-2xl shadow-xs lg:sticky lg:top-24 lg:col-span-5">
          <CardHeader>
            <CardTitle className="font-serif text-2xl font-bold text-foreground">
              {isBuyNow ? "Express Order Summary" : "Order Summary"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-3">
              {summary.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {item.image_url && (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border bg-muted">
                        <Image
                          src={item.image_url}
                          alt={item.product_title}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {item.product_title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.pot_color} · {item.size} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-semibold text-foreground">
                    {formatCurrencyPrice(item.line_total)}
                  </span>
                </div>
              ))}
            </div>

            <Separator />

            {!summary.coupon_code && <SubscribedCouponBanner />}

            {isBuyNow ? (
              appliedBuyNowCoupon ? (
                <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-primary">
                    <Tag className="h-3.5 w-3.5" />
                    {appliedBuyNowCoupon.code} applied
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Remove coupon"
                    onClick={() => setAppliedBuyNowCoupon(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleApplyBuyNowCoupon} className="flex gap-2">
                  <Input
                    placeholder="Promo code (e.g. WELCOME10)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={previewCoupon.isPending || !couponInput.trim()}
                  >
                    {previewCoupon.isPending ? "Applying..." : "Apply"}
                  </Button>
                </form>
              )
            ) : (
              <CouponInput appliedCode={summary.coupon_code || null} />
            )}

            <Separator />

            <div className="space-y-1.5">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatCurrencyPrice(summary.subtotal)}</span>
              </div>
              {summary.discount > 0 && (
                <div className="flex justify-between font-medium text-primary">
                  <span>Discount ({summary.coupon_code})</span>
                  <span>-{formatCurrencyPrice(summary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-bold text-foreground">
                <span>Total</span>
                <span>{formatCurrencyPrice(summary.total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
