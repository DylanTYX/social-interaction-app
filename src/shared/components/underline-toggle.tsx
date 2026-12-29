"use client";

import type { ReactNode } from "react";

import { Toggle } from "@/shared/components/ui/toggle";
import { cn } from "@/shared/lib/utils";

/**
 * A row of underlined choices with one always pressed. It looks like tabs but
 * switches what the page is about, so it is announced as pressed buttons.
 */
export function UnderlineToggle<TValue extends string>({
  value,
  onValueChange,
  options,
  className,
  ...props
}: {
  value: TValue;
  onValueChange: (next: TValue) => void;
  options: ReadonlyArray<{
    value: TValue;
    label: string;
    /** A quieter note after the label, such as a count. */
    detail?: ReactNode;
  }>;
  className?: string;
  "aria-label": string;
}) {
  return (
    <div
      data-slot="underline-toggle"
      role="group"
      className={cn(
        "flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border",
        className,
      )}
      {...props}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          pressed={option.value === value}
          onPressedChange={() => onValueChange(option.value)}
          className="-mb-px h-auto min-w-0 gap-1.5 rounded-none border-b-2 border-transparent px-0 pb-3 text-muted-foreground duration-150 hover:bg-transparent hover:text-foreground focus-visible:border-transparent focus-visible:ring-primary-muted data-[state=on]:border-primary data-[state=on]:bg-transparent data-[state=on]:text-foreground data-[state=on]:focus-visible:border-primary"
        >
          {option.label}
          {option.detail !== undefined && (
            <span className="text-xs font-normal text-muted-foreground/70 tabular-nums">
              {option.detail}
            </span>
          )}
        </Toggle>
      ))}
    </div>
  );
}
