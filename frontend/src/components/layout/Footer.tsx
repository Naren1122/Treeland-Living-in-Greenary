"use client";

import Image from "next/image";
import Link from "next/link";

import { Separator } from "@/components/ui/separator";
import { NewsletterForm } from "@/features/notifications/NewsletterForm";

export function Footer() {

  return (
    <footer className="mt-auto border-t border-primary/20 bg-primary text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Image
                src="/logo.webp"
                alt="Treeland"
                width={32}
                height={32}
                className="h-8 w-8 rounded-md bg-background/95 p-0.5 object-contain"
              />
              <span className="font-serif text-2xl font-semibold tracking-tight text-primary-foreground">
                Treeland
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/75">
              Curated indoor plants, artisan ceramic planters, and mindful botanical care for
              calm, lived-in spaces.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-primary-foreground">
              Shop
            </h3>
            <ul className="space-y-2 text-sm text-primary-foreground/75">
              <li>
                <Link href="/collections/all" className="hover:text-primary-foreground">
                  All Plants
                </Link>
              </li>
              <li>
                <Link href="/collections/indoor-plants" className="hover:text-primary-foreground">
                  Indoor Plants
                </Link>
              </li>
              <li>
                <Link href="/collections/pots-planters" className="hover:text-primary-foreground">
                  Pots &amp; Planters
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-primary-foreground">
              Customer Care
            </h3>
            <ul className="space-y-2 text-sm text-primary-foreground/75">
              <li>
                <Link href="/account" className="hover:text-primary-foreground">
                  Order History &amp; Wishlist
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-primary-foreground">
                  Checkout
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-primary-foreground">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-primary-foreground">
              Botanical Notes
            </h3>
            <p className="text-sm text-primary-foreground/75">
              Seasonal care guides and quiet restock alerts.
            </p>
            <NewsletterForm />
          </div>
        </div>

        <Separator className="my-8 bg-primary-foreground/15" />

        <div className="flex flex-col items-center justify-between gap-2 text-xs text-primary-foreground/70 sm:flex-row">
          <p>© 2026 Treeland. Rooted in calm.</p>
          <p>Indoor Plants · Artisan Planters · Botanical Care</p>
        </div>
      </div>
    </footer>
  );
}
