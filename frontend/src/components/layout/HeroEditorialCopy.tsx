"use client";

import { Fragment, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

type HeroWord = {
  text: string;
  italic?: boolean;
};

const HERO_HEADING_WORDS: readonly HeroWord[] = [
  { text: "Bring" },
  { text: "quiet" },
  { text: "nature", italic: true },
  { text: "into" },
  { text: "every" },
  { text: "room." },
];

const WORD_DURATION_S = 0.5;
const WORD_STAGGER_S = 0.3;
const HOLD_DURATION_S = 1.6;
const RESET_DURATION_S = 0.45;
const RESET_PAUSE_S = 0.15;

export function HeroEditorialCopy() {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<"reveal" | "reset">("reveal");
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const delayMs =
      phase === "reveal"
        ? ((HERO_HEADING_WORDS.length - 1) * WORD_STAGGER_S +
            WORD_DURATION_S +
            HOLD_DURATION_S) *
          1000
        : (RESET_DURATION_S + RESET_PAUSE_S) * 1000;

    const timer = window.setTimeout(() => {
      if (phase === "reveal") {
        setPhase("reset");
      } else {
        setCycle((prev) => prev + 1);
        setPhase("reveal");
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [phase, prefersReducedMotion]);

  const isResetting = !prefersReducedMotion && phase === "reset";

  return (
    <div className="space-y-4 lg:col-span-5">
      <motion.p
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut", delay: 0 }}
        className="inline-block rounded-sm bg-accent/15 px-2.5 py-1 text-[11px] font-semibold tracking-widest text-accent uppercase"
      >
        Botanical Living
      </motion.p>

      <h1 className="font-serif text-3xl leading-[1.1] font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]">
        <motion.span
          animate={{ opacity: isResetting ? 0 : 1 }}
          transition={{
            duration: isResetting ? RESET_DURATION_S : 0,
            ease: "easeOut",
          }}
          className="block"
        >
          {HERO_HEADING_WORDS.map((word, index) => {
            const WordTag = word.italic ? motion.em : motion.span;

            return (
              <Fragment key={`${cycle}-${word.text}`}>
                {index > 0 && " "}
                <WordTag
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 10 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: WORD_DURATION_S,
                    ease: "easeOut",
                    delay: prefersReducedMotion ? 0 : index * WORD_STAGGER_S,
                  }}
                  className={
                    word.italic
                      ? "inline-block italic font-medium"
                      : "inline-block"
                  }
                >
                  {word.text}
                </WordTag>
              </Fragment>
            );
          })}
        </motion.span>
      </h1>

      <motion.p
        initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut", delay: 0.52 }}
        className="max-w-md text-base leading-relaxed text-muted-foreground"
      >
        Curated indoor plants, sculptural ceramic planters, and thoughtful care
        essentials crafted for warm, restorative interiors.
      </motion.p>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut", delay: 0.7 }}
        className="space-y-6"
      >
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button size="lg" nativeButton={false} render={<Link href="/collections/all" />}>
            Shop All Plants
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="bg-card"
            nativeButton={false}
            render={<Link href="/collections/indoor-plants" />}
          >
            Explore Indoor
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-5 text-xs text-muted-foreground">
          <span>Nursery-Acclimated</span>
          <span>·</span>
          <span>Artisan Ceramic Pots</span>
          <span>·</span>
          <span>Cash on Delivery</span>
        </div>
      </motion.div>
    </div>
  );
}
