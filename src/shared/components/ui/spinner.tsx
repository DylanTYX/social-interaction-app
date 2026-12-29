import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/** Decorative: the words beside it say what is happening. */
export function Spinner({
  className,
  ...props
}: ComponentProps<typeof Loader2>) {
  return (
    <Loader2
      data-slot="spinner"
      className={cn("size-4 animate-spin", className)}
      aria-hidden
      {...props}
    />
  );
}
