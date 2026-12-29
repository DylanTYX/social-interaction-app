"use client";

import { RadioGroup } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/** A group of `ChoiceCard`s, of which one can be chosen. */
export function ChoiceCards({
  className,
  ...props
}: ComponentProps<typeof RadioGroup.Root>) {
  return (
    <RadioGroup.Root
      data-slot="choice-cards"
      className={cn("grid gap-3", className)}
      {...props}
    />
  );
}

export function ChoiceCard({
  className,
  ...props
}: ComponentProps<typeof RadioGroup.Item>) {
  return (
    <RadioGroup.Item
      data-slot="choice-card"
      className={cn(
        "flex flex-col rounded-xl border border-border bg-card p-4 text-left transition-[border-color,background-color,box-shadow] outline-none",
        "hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
        "data-[state=checked]:border-primary data-[state=checked]:bg-primary-subtle data-[state=checked]:ring-1 data-[state=checked]:ring-primary",
        className,
      )}
      {...props}
    />
  );
}
