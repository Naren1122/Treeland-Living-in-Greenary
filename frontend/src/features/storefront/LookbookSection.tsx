"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { SectionHeading } from "@/components/layout/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { type Lookbook, useFormattedPrice } from "./useStorefront";

interface LookbookSectionProps {
  lookbooks: Lookbook[];
}

export function LookbookSection({ lookbooks }: LookbookSectionProps) {
  const formatPrice = useFormattedPrice();

  if (lookbooks.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
      <SectionHeading
        title="Shop the Lookbook"
        subtitle="Explore styled botanical spaces and tap any hotspot to shop the exact plant."
        withSeparator
      />

      <div className="space-y-10">
        {lookbooks.map((lookbook) => {
          const isComparison = Boolean(lookbook.before_image_url);

          return (
            <div
              key={lookbook.id}
              className="grid items-center gap-6 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6 lg:grid-cols-12 lg:gap-8"
            >
              <div className="lg:col-span-7">
                {isComparison ? (
                  <BeforeAfterSlider
                    beforeUrl={lookbook.before_image_url!}
                    afterUrl={lookbook.image_url || "/story-botanical.jpg"}
                    alt={lookbook.title}
                  />
                ) : (
                  <div className="relative aspect-[4/3] max-h-[440px] w-full overflow-hidden rounded-xl border border-border bg-muted shadow-sm">
                    <Image
                      src={lookbook.image_url || "/story-botanical.jpg"}
                      alt={lookbook.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 56vw"
                      className="object-cover"
                    />

                    {lookbook.pins.map((pin) => (
                      <Popover key={pin.id}>
                        <PopoverTrigger
                          render={
                            <button
                              type="button"
                              aria-label={`Inspect ${pin.product_title}`}
                              style={{
                                left: `${pin.x_percent}%`,
                                top: `${pin.y_percent}%`,
                              }}
                              className="group absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow-md transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/60 opacity-60" />
                              <span className="relative h-2 w-2 rounded-full bg-white" />
                            </button>
                          }
                        />

                        <PopoverContent className="w-64 p-3">
                          <div className="flex items-center gap-3">
                            {pin.product_image && (
                              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
                                <Image
                                  src={pin.product_image}
                                  alt={pin.product_title}
                                  fill
                                  sizes="56px"
                                  className="object-cover"
                                />
                              </div>
                            )}
                            <div className="min-w-0 flex-1 space-y-1">
                              {pin.label && (
                                <p className="text-[11px] font-medium text-accent uppercase">
                                  {pin.label}
                                </p>
                              )}
                              <p className="truncate text-sm font-medium text-foreground">
                                {pin.product_title}
                              </p>
                              {pin.product_price && (
                                <p className="text-xs font-semibold text-primary">
                                  {formatPrice(pin.product_price)}
                                </p>
                              )}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            className="mt-3 w-full rounded-full"
                            nativeButton={false}
                            render={<Link href={`/products/${pin.product_slug}`} />}
                          >
                            View Plant
                            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                          </Button>
                        </PopoverContent>
                      </Popover>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="space-y-2">
                  <Badge variant="outline" className="gap-1 text-[11px]">
                    <Sparkles className="h-3 w-3 text-accent" />
                    {isComparison ? "Room Transformation" : "Styled Space"}
                  </Badge>
                  <h3 className="font-serif text-2xl font-bold text-foreground sm:text-[1.65rem]">
                    {lookbook.title}
                  </h3>
                  {lookbook.subtitle && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {lookbook.subtitle}
                    </p>
                  )}
                </div>

                {!isComparison && lookbook.pins.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-4">
                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Featured in this Room
                    </p>
                    <div className="space-y-2">
                      {lookbook.pins.map((pin) => (
                        <Link
                          key={pin.id}
                          href={`/products/${pin.product_slug}`}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 p-2.5 transition-colors hover:bg-muted/70"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {pin.product_image && (
                              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
                                <Image
                                  src={pin.product_image}
                                  alt={pin.product_title}
                                  fill
                                  sizes="40px"
                                  className="object-cover"
                                />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {pin.product_title}
                              </p>
                              {pin.product_price && (
                                <p className="text-xs font-semibold text-primary">
                                  {formatPrice(pin.product_price)}
                                </p>
                              )}
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {isComparison && (
                  <p className="border-t border-border pt-4 text-xs text-muted-foreground">
                    Drag the slider handle left or right to compare the room before and
                    after styling with Treeland greenery.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
