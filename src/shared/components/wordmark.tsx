import { cn } from "@/shared/lib/utils";

interface WordmarkProps {
  /** Shows the initials only, for a collapsed sidebar. */
  compact?: boolean;
  className?: string;
  accentClassName?: string;
}

/** The product name, with its second half in the accent colour. */
export function Wordmark({
  compact = false,
  className,
  accentClassName,
}: WordmarkProps) {
  return (
    <span
      data-slot="wordmark"
      className={cn("font-display font-bold tracking-[-0.02em]", className)}
    >
      {compact ? "C" : "Convo"}
      <span className={accentClassName}>{compact ? "T" : "Trainer"}</span>
    </span>
  );
}
