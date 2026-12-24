import { ArrowRight } from "lucide-react";

interface CardHoverOverlayProps {
  title: string;
  subtitle?: string;
  ctaLabel: string;
  titleSize?: "md" | "lg";
}

/**
 * Shared Forest Green hover overlay with animated title, optional subtitle, and pill CTA.
 */
export function CardHoverOverlay({
  title,
  subtitle,
  ctaLabel,
  titleSize = "md",
}: CardHoverOverlayProps) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-primary/65 p-4 text-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:p-6">
      <h3
        className={`line-clamp-2 translate-y-2 font-serif font-semibold text-primary-foreground transition-transform duration-300 group-hover:translate-y-0 ${
          titleSize === "lg" ? "text-3xl" : "text-xl sm:text-2xl"
        }`}
      >
        {title}
      </h3>
      {subtitle && (
        <p className="translate-y-2 text-sm font-medium text-primary-foreground/90 transition-transform duration-300 group-hover:translate-y-0">
          {subtitle}
        </p>
      )}
      <span className="inline-flex translate-y-2 items-center rounded-full bg-background px-4 py-1.5 text-xs font-semibold text-primary shadow-sm transition-transform duration-300 group-hover:translate-y-0 sm:px-5 sm:py-2">
        {ctaLabel}
        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
      </span>
    </div>
  );
}
