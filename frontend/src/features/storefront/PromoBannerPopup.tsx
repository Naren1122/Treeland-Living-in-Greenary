"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { BannerPromoMeta } from "./BannerPromoMeta";
import { type Banner, getBannerHref } from "./useStorefront";

interface PromoBannerPopupProps {
  banners: Banner[];
}

export function PromoBannerPopup({ banners }: PromoBannerPopupProps) {
  const featured = banners[0];
  const [dismissed, setDismissed] = useState(false);

  if (!featured || dismissed) return null;

  const handleClose = () => setDismissed(true);

  return (
    <Dialog open onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="overflow-hidden border-primary/15 p-0 sm:max-w-2xl">
        <div className="grid sm:grid-cols-12">
          <div className="relative flex min-h-56 items-center justify-center bg-muted/40 p-4 sm:col-span-5 sm:min-h-80">
            <div className="relative h-56 w-full sm:h-72">
              <Image
                src={featured.image_url || "/hero-botanical.jpg"}
                alt={featured.title}
                fill
                sizes="(max-width: 640px) 100vw, 280px"
                className="object-contain"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-5 p-6 sm:col-span-7 sm:p-7">
            <div className="space-y-3.5">
              <p className="text-[11px] font-semibold tracking-widest text-accent uppercase">
                Seasonal Botanical Offer
              </p>

              <BannerPromoMeta banner={featured} />

              <DialogHeader className="space-y-1.5 text-left">
                <DialogTitle className="font-serif text-2xl leading-snug text-primary sm:text-3xl">
                  {featured.title}
                </DialogTitle>
                {featured.subtitle && (
                  <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                    {featured.subtitle}
                  </DialogDescription>
                )}
              </DialogHeader>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <Button
                size="lg"
                className="flex-1 rounded-full"
                nativeButton={false}
                onClick={handleClose}
                render={<Link href={getBannerHref(featured)} />}
              >
                {featured.cta_text || "Shop Now"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="rounded-full"
                onClick={handleClose}
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
