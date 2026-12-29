import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";
import { TILE_COLORS } from "@/shared/lib/tile-colors";
import { cn } from "@/shared/lib/utils";

interface RoundTagProps {
  type: InterviewRoundType;
  /** Shown after the name when given. */
  durationMinutes?: number;
  className?: string;
}

/** A round's name in its identity colour. */
export function RoundTag({ type, durationMinutes, className }: RoundTagProps) {
  const spec = ROUND_TYPE_SPECS[type];
  return (
    <span
      data-slot="round-tag"
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-2 font-sans text-xs font-semibold tracking-normal",
        TILE_COLORS[spec.accent],
        className,
      )}
    >
      {spec.label}
      {durationMinutes !== undefined && (
        <span className="font-medium tabular-nums opacity-70">
          {durationMinutes}m
        </span>
      )}
    </span>
  );
}
