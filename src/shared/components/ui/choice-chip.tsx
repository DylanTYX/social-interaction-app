"use client";

import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

/** A selectable pill: one of a small set of mutually exclusive options. */
export function ChoiceChip({
  selected,
  onClick,
  icon,
  children,
  hint,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: ReactNode;
  children: ReactNode;
  /** Secondary text inside the chip, e.g. "Type your answers". */
  hint?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm transition-colors",
        "focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]",
        selected
          ? "border-primary bg-primary-subtle text-primary-emphasis"
          : "border-border bg-background text-muted-foreground hover:bg-accent",
        className,
      )}
    >
      {icon}
      <span className="font-medium">{children}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </button>
  );
}
