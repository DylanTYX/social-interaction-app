"use client";

import { RadioGroup } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
}

/** One choice out of a few short options, side by side. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onValueChange,
  className,
  ...props
}: Omit<
  ComponentProps<typeof RadioGroup.Root>,
  "value" | "onValueChange" | "children"
> & {
  options: readonly SegmentedOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
}) {
  return (
    <RadioGroup.Root
      data-slot="segmented-control"
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      orientation="horizontal"
      className={cn(
        "grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-secondary p-1",
        className,
      )}
      {...props}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className={cn(
            "inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none",
            "hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50",
            "data-[state=checked]:bg-card data-[state=checked]:text-foreground data-[state=checked]:shadow-soft-md",
            "[&_svg]:size-4 [&_svg]:shrink-0",
          )}
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
