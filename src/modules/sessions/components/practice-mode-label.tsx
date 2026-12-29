import { MessageSquare, Mic } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/** "Spoken" or "Typed", with its icon. */
export function PracticeModeLabel({
  mode,
  className,
  iconClassName,
  ...props
}: ComponentProps<"span"> & {
  mode: "text" | "voice";
  iconClassName?: string;
}) {
  const Icon = mode === "voice" ? Mic : MessageSquare;
  return (
    <span
      data-slot="practice-mode-label"
      className={cn("inline-flex items-center gap-1", className)}
      {...props}
    >
      <Icon className={cn("h-3.5 w-3.5", iconClassName)} aria-hidden />
      {mode === "voice" ? "Spoken" : "Typed"}
    </span>
  );
}
