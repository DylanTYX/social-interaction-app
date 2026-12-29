import type { ComponentProps } from "react";

import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";

/** One box holding a text area and a footer, focused as a single field. */
export function TextComposer({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="text-composer"
      className={cn(
        "rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary-muted",
        className,
      )}
      {...props}
    />
  );
}

export function TextComposerInput({
  className,
  ...props
}: ComponentProps<typeof Textarea>) {
  return (
    <Textarea
      className={cn(
        "block rounded-none rounded-t-xl border-0 px-4 py-3 text-sm leading-relaxed text-foreground shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-0 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export function TextComposerFooter({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="text-composer-footer"
      className={cn(
        "flex items-center justify-between gap-3 border-t border-border px-3 py-2",
        className,
      )}
      {...props}
    />
  );
}
