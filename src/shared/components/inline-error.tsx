import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/** What went wrong with a form or an action, announced where it happened. */
export function InlineError({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="inline-error"
      role="alert"
      className={cn("text-sm text-destructive", className)}
      {...props}
    />
  );
}
