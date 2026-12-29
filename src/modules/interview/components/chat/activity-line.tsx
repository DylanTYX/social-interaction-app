import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/** A spinner and what it is waiting for, in the transcript. */
export function ActivityLine({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="activity-line"
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground",
        className,
      )}
      {...props}
    >
      <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
      {children}
    </div>
  );
}
