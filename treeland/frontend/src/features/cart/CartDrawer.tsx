"use client";

import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { EmptyState } from "@/components/layout/EmptyState";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { SubscribedCouponBanner } from "@/features/notifications/SubscribedCouponBanner";
import { formatCurrencyPrice } from "@/features/storefront/useStorefront";
import { getApiErrorMessage } from "@/lib/api-client";
import { useAppStore } from "@/lib/store";

import { CouponInput } from "./CouponInput";
import { useCart, useRemoveCartItem, useUpdateCartItem } from "./useCart";

export function CartDrawer() {
  const router = useRouter();
  const accessToken = useAppStore((s) => s.accessToken);
  const open = useAppStore((s) => s.cartDrawerOpen);
  const setOpen = useAppStore((s) => s.setCartDrawerOpen);
  const { data: cart, isPending } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();

  const handleQuantityChange = (itemId: string, nextQty: number) => {
    if (nextQty < 1) {
      removeItem.mutate(itemId);
      return;
    }
    updateItem.mutate(
      { itemId, quantity: nextQty },
      {
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Could not update quantity.", "quantity"));
        },
      }
    );
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="flex w-[90vw] max-w-md flex-col p-0">
        <SheetHeader className="border-b px-4 py-4">
          <SheetTitle className="flex items-center gap-2 font-serif text-2xl text-primary">
            <ShoppingBag className="h-5 w-5" />
            Your Cart ({cart?.item_count ?? 0})
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-md" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          ) : !cart || cart.items.length === 0 ? (
            <EmptyState
              title="Your cart is empty"
              description="Explore our botanical collection and add a plant to get started."
              action={
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link href="/collections/all" onClick={() => setOpen(false)} />
                  }
                >
                  Shop All Plants
                </Button>
              }
            />
          ) : (
            cart.items.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 rounded-lg border bg-card p-3"
              >
                <Link
                  href={`/products/${item.product_slug}`}
                  onClick={() => setOpen(false)}
                  className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md bg-muted"
                >
                  {item.image_url ? (
                    <Image
                      src={item.image_url}
                      alt={item.product_title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[10px] text-muted-foreground">
                      No img
                    </div>
                  )}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${item.product_slug}`}
                        onClick={() => setOpen(false)}
                        className="block truncate font-serif text-base font-medium text-primary hover:underline"
                      >
                        {item.product_title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {item.pot_color} · {item.size}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Remove ${item.product_title}`}
                      disabled={removeItem.isPending}
                      onClick={() => removeItem.mutate(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 rounded-md border">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Decrease quantity"
                        disabled={updateItem.isPending}
                        onClick={() =>
                          handleQuantityChange(item.id, (item.quantity ?? 1) - 1)
                        }
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="min-w-6 text-center text-xs font-medium">
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Increase quantity"
                        disabled={updateItem.isPending}
                        onClick={() =>
                          handleQuantityChange(item.id, (item.quantity ?? 1) + 1)
                        }
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>

                    <span className="text-sm font-semibold">
                      {formatCurrencyPrice(item.line_total)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart && cart.items.length > 0 && (
          <SheetFooter className="space-y-3 border-t bg-background p-4">
            {!cart.coupon_code && <SubscribedCouponBanner />}
            <CouponInput appliedCode={cart.coupon_code} />
            <Separator />
            <div className="w-full space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatCurrencyPrice(cart.subtotal)}</span>
              </div>
              {Number(cart.discount) > 0 && (
                <div className="flex justify-between text-primary">
                  <span>Discount</span>
                  <span>-{formatCurrencyPrice(cart.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{formatCurrencyPrice(cart.total)}</span>
              </div>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                setOpen(false);
                if (!accessToken) {
                  toast.info("Please sign in to proceed to checkout");
                  router.push("/login");
                  return;
                }
                router.push("/checkout");
              }}
            >
              Proceed to Checkout
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
