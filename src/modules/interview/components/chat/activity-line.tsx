import type { ComponentProps } from "react";

import { Spinner } from "@/shared/components/ui/spinner";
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
      <Spinner className="text-primary" />
      {children}
    </div>
  );
}
