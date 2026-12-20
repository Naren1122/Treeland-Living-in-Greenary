import type * as React from "react";
import { cn } from "cn";

type ContainerSize = "default" | "narrow" | "product" | "centered";

const sizeClasses: Record<ContainerSize, string> = {
  default: "mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8",
  narrow: "mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8",
  product: "mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8",
  centered: "mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12",
};

interface PageContainerProps extends React.ComponentProps<"main"> {
  size?: ContainerSize;
}

/**
 * Responsive page wrapper providing consistent horizontal padding and max-width across breakpoints.
 */
export function PageContainer({
  size = "default",
  className,
  children,
  ...props
}: PageContainerProps) {
  return (
    <main className={cn(sizeClasses[size], className)} {...props}>
      {children}
    </main>
  );
}
