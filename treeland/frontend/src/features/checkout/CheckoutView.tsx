"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Truck } from "lucide-react";
import Link from "next/link";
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
import { useAddresses, useMe } from "@/features/auth/useAuth";
import { useCart } from "@/features/cart/useCart";
import { type Order, useCheckout } from "@/features/orders/useOrders";
import { ApiError } from "@/lib/api-client";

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
  const { data: cart, isPending: cartLoading } = useCart();
  const { data: me } = useMe();
  const { data: addresses } = useAddresses();
  const checkout = useCheckout();
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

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

  useEffect(() => {
    const defaultAddr =
      addresses?.results.find((a) => a.is_default) ?? addresses?.results[0];
    if (!me && !defaultAddr) return;

    reset((prev) => ({
      ...prev,
      email: prev.email || me?.email || "",
      shipping_full_name: prev.shipping_full_name || defaultAddr?.full_name || "",
      shipping_phone: prev.shipping_phone || defaultAddr?.phone || "",
      shipping_street_line_1:
        prev.shipping_street_line_1 || defaultAddr?.street_line_1 || "",
      shipping_street_line_2:
        prev.shipping_street_line_2 || defaultAddr?.street_line_2 || "",
      shipping_city: prev.shipping_city || defaultAddr?.city || "",
      shipping_state: prev.shipping_state || defaultAddr?.state || "",
      shipping_postal_code:
        prev.shipping_postal_code || defaultAddr?.postal_code || "",
      shipping_country: prev.shipping_country || defaultAddr?.country || "Nepal",
    }));
  }, [me, addresses, reset]);

  const onSubmit = (values: CheckoutValues) => {
    checkout.mutate(
      {
        ...values,
        shipping_street_line_2: values.shipping_street_line_2 ?? "",
      },
      {
        onSuccess: (order) => {
          toast.success(`Order ${order.order_number} confirmed!`);
          setConfirmedOrder(order);
        },
        onError: (err) => {
          const data = err instanceof ApiError ? err.data : null;
          const firstMsg =
            data && typeof data === "object"
              ? String(Object.values(data as Record<string, unknown>)[0])
              : "Could not complete checkout.";
          toast.error(firstMsg);
        },
      }
    );
  };

  if (confirmedOrder) {
    return (
      <PageContainer size="narrow" className="space-y-6">
        <Card className="mx-auto max-w-xl">
          <CardHeader className="text-center">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-primary" />
            <CardTitle className="font-serif text-3xl text-primary">
              Order Confirmed!
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Order <span className="font-mono font-semibold">{confirmedOrder.order_number}</span> ·{" "}
              Cash on Delivery
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-2 rounded-md border bg-muted/30 p-3">
              {confirmedOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span className="truncate">
                    {item.product_title} ({item.pot_color} · {item.size}) × {item.quantity}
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
              <div className="flex justify-between text-base font-semibold">
                <span>Total (Pay on Delivery)</span>
                <span>${confirmedOrder.total}</span>
              </div>
            </div>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Button
                className="flex-1"
                nativeButton={false}
                render={<Link href="/collections/all" />}
              >
                Continue Shopping
              </Button>
              {me && (
                <Button
                  variant="outline"
                  className="flex-1"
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

  if (cartLoading) {
    return (
      <PageContainer size="narrow" className="space-y-6">
        <Skeleton className="h-16 w-full rounded-lg" />
        <div className="grid gap-6 md:grid-cols-[1fr_360px]">
          <Skeleton className="h-96 rounded-lg" />
          <Skeleton className="h-64 rounded-lg" />
        </div>
      </PageContainer>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <PageContainer size="centered">
        <EmptyState
          title="Your cart is empty"
          description="Add some plants to your cart before checking out."
          action={
            <Button variant="outline" nativeButton={false} render={<Link href="/collections/all" />}>
              Browse Plants
            </Button>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="narrow" className="space-y-6">
      <PageHeader
        title="Checkout"
        description="Complete your shipping details for Cash on Delivery."
      />

      <div className="grid gap-6 md:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-2xl">Shipping Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                <Label htmlFor="shipping_street_line_2">Apartment / Landmark (Optional)</Label>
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

              <Separator />

              <div className="flex items-center justify-between rounded-md border bg-muted/40 p-3 text-sm">
                <div className="flex items-center gap-2 font-medium">
                  <Truck className="h-4 w-4 text-primary" />
                  Payment Method
                </div>
                <Badge variant="secondary">Cash on Delivery</Badge>
              </div>

              <Button type="submit" className="w-full" disabled={checkout.isPending}>
                {checkout.isPending
                  ? "Placing Order..."
                  : `Place Order ($${Number(cart.total).toFixed(2)})`}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="font-serif text-2xl">Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-2.5">
              {cart.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.product_title}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.pot_color} · {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium">
                    ${Number(item.line_total).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <Separator />
            <div className="space-y-1.5">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>${Number(cart.subtotal).toFixed(2)}</span>
              </div>
              {Number(cart.discount) > 0 && (
                <div className="flex justify-between text-primary">
                  <span>Discount ({cart.coupon_code})</span>
                  <span>-${Number(cart.discount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>${Number(cart.total).toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
