"use client";

import { Search } from "lucide-react";
import type { ComponentProps } from "react";

import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";

/** A text field with a magnifier. `className` sizes the whole control. */
export function SearchInput({
  onChange,
  className,
  ...props
}: Omit<ComponentProps<typeof Input>, "onChange" | "value"> & {
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div data-slot="search-input" className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground/70"
        aria-hidden
      />
      <Input
        onChange={(event) => onChange(event.target.value)}
        className="pl-9"
        {...props}
      />
    </div>
  );
}
