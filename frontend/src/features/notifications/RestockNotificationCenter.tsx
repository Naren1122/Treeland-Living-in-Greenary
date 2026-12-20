"use client";

import { ArrowRight, Bell, Check, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAppStore } from "@/lib/store";

import { useMarkRestockAlertRead, useMyRestockAlerts } from "./useNotifications";

export function RestockNotificationCenter() {
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const accessToken = useAppStore((s) => s.accessToken);
  const isAuthenticated = Boolean(hasHydrated && accessToken);

  const { data: alerts = [] } = useMyRestockAlerts(isAuthenticated);
  const markRead = useMarkRestockAlertRead();
  const [dismissedPopupIds, setDismissedPopupIds] = useState<Record<string, boolean>>({});

  if (!isAuthenticated) return null;

  const popupAlert = alerts.find((a) => !dismissedPopupIds[a.id]);

  const handleDismissPopup = (id: string) => {
    setDismissedPopupIds((prev) => ({ ...prev, [id]: true }));
    markRead.mutate(id);
  };

  return (
    <>
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Restock notifications"
              className="relative text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
            />
          }
        >
          <Bell className="h-5 w-5" />
          {alerts.length > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
              {alerts.length}
            </span>
          )}
        </PopoverTrigger>

        <PopoverContent align="end" className="w-80 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Restock Alerts
            </span>
            {alerts.length > 0 && (
              <Badge variant="secondary" className="text-[11px]">
                {alerts.length} new
              </Badge>
            )}
          </div>

          {alerts.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No new back-in-stock notifications.
            </p>
          ) : (
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center gap-2.5 rounded-md border p-2 text-xs"
                >
                  {alert.product_image && (
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                      <Image
                        src={alert.product_image}
                        alt={alert.product_title}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${alert.product_slug}`}
                      onClick={() => markRead.mutate(alert.id)}
                      className="block truncate font-medium text-foreground hover:underline"
                    >
                      {alert.product_title}
                    </Link>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {alert.pot_color} · {alert.size} is back in stock!
                    </p>
                  </div>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Mark ${alert.product_title} read`}
                    onClick={() => markRead.mutate(alert.id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </PopoverContent>
      </Popover>

      {popupAlert && (
        <Dialog open onOpenChange={(open) => !open && handleDismissPopup(popupAlert.id)}>
          <DialogContent className="overflow-hidden border-border p-0 sm:max-w-md">
            {popupAlert.product_image && (
              <div className="relative aspect-[16/9] w-full bg-muted">
                <Image
                  src={popupAlert.product_image}
                  alt={popupAlert.product_title}
                  fill
                  sizes="(max-width: 640px) 100vw, 448px"
                  className="object-cover"
                />
              </div>
            )}

            <div className="space-y-4 p-6">
              <Badge className="gap-1.5 bg-accent text-accent-foreground">
                <Sparkles className="h-3 w-3" />
                Back in Stock!
              </Badge>

              <DialogHeader className="space-y-1 text-left">
                <DialogTitle className="font-serif text-2xl text-primary">
                  {popupAlert.product_title}
                </DialogTitle>
                <DialogDescription>
                  Good news! Your requested{" "}
                  <span className="font-medium text-foreground">
                    {popupAlert.pot_color} · {popupAlert.size}
                  </span>{" "}
                  plant is now available to order.
                </DialogDescription>
              </DialogHeader>

              <div className="flex items-center gap-3 pt-1">
                <Button
                  className="flex-1"
                  nativeButton={false}
                  onClick={() => handleDismissPopup(popupAlert.id)}
                  render={<Link href={`/products/${popupAlert.product_slug}`} />}
                >
                  View Plant
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => handleDismissPopup(popupAlert.id)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
