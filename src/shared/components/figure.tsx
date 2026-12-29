import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

const figureVariants = cva(
  "font-display font-semibold tracking-tight text-navy tabular-nums",
  {
    variants: {
      // `leading-none` is part of each size because tailwind-merge drops a line
      // height that comes before a font size.
      size: {
        lg: "text-lg leading-none",
        xl: "text-xl leading-none",
        "2xl": "text-2xl leading-none",
        "3xl": "text-3xl leading-none",
        "4xl": "text-4xl leading-none",
        "5xl": "text-5xl leading-none",
      },
    },
    defaultVariants: { size: "3xl" },
  },
);

/** A headline number: a score, a total, a duration. */
export function Figure({
  as: Tag = "p",
  size,
  className,
  ...props
}: ComponentProps<"p"> &
  VariantProps<typeof figureVariants> & { as?: "p" | "span" | "dd" }) {
  return (
    <Tag
      data-slot="figure"
      className={cn(figureVariants({ size }), className)}
      {...props}
    />
  );
}

/** The unit after a `Figure`, in body type so the number stays the headline. */
export function FigureUnit({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="figure-unit"
      className={cn(
        "ml-1 font-sans text-xs font-medium tracking-normal text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
