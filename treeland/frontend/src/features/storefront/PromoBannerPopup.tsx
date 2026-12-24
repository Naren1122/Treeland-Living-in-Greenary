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
      <DialogContent className="overflow-hidden border-primary/15 p-0 sm:max-w-xl">
        <div className="flex flex-col">
          <div className="relative w-full bg-muted/30">
            <Image
              src={featured.image_url || "/hero-botanical.jpg"}
              alt={featured.title}
              width={1200}
              height={675}
              sizes="(max-width: 640px) 100vw, 576px"
              className="h-auto max-h-[48vh] w-full object-contain"
              priority
            />
          </div>

          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold tracking-widest text-accent uppercase">
                  Seasonal Botanical Offer
                </p>
                <BannerPromoMeta banner={featured} />
              </div>

              <DialogHeader className="space-y-1 text-left">
                <DialogTitle className="font-serif text-xl leading-snug text-primary sm:text-2xl">
                  {featured.title}
                </DialogTitle>
                {featured.subtitle && (
                  <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                    {featured.subtitle}
                  </DialogDescription>
                )}
              </DialogHeader>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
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
