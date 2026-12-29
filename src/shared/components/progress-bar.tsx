import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

const fillVariants = cva("block h-full rounded-full", {
  variants: {
    tone: {
      primary: "bg-primary",
      success: "bg-success",
      warning: "bg-warning",
    },
  },
  defaultVariants: { tone: "primary" },
});

/**
 * A horizontal bar filled to a percentage. Silent to screen readers unless the
 * caller passes a role and a name.
 */
export function ProgressBar({
  percent,
  tone,
  className,
  fillClassName,
  ...props
}: ComponentProps<"span"> &
  VariantProps<typeof fillVariants> & {
    /** 0 to 100. */
    percent: number;
    fillClassName?: string;
  }) {
  return (
    <span
      data-slot="progress-bar"
      className={cn(
        "block h-2 overflow-hidden rounded-full bg-muted",
        className,
      )}
      {...props}
    >
      <span
        data-slot="progress-bar-fill"
        className={cn(fillVariants({ tone }), fillClassName)}
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}
