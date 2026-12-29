"use client";

import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

import { Label } from "./label";

/** One field: a label, its control, and optional helper text. */
export function Field({
  label,
  htmlFor,
  hint,
  aside,
  className,
  children,
}: {
  label: ReactNode;
  /**
   * Required whenever `label` names a real control — this is the only wiring.
   */
  htmlFor?: string;
  /** Helper text below the control. */
  hint?: ReactNode;
  /**
   * Right-aligned content on the label row — a character counter, a length
   * readout.
   */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const hintId = hint && htmlFor ? `${htmlFor}-hint` : undefined;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={htmlFor}>{label}</Label>
        {aside}
      </div>
      {children}
      {hint && (
        // 6px, tighter than the 8px above the control, so the hint reads as
        // part of this field rather than as the start of the next one.
        <div
          id={hintId}
          className="mt-1.5 text-xs leading-5 text-muted-foreground"
        >
          {hint}
        </div>
      )}
    </div>
  );
}

/** A titled group of fields. */
export function FieldSection({
  title,
  className,
  children,
}: {
  title: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("space-y-2", className)}>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h4>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

/** The id `Field` will give its hint, so a control can point at it. */
export function fieldHintId(htmlFor: string): string {
  return `${htmlFor}-hint`;
}
