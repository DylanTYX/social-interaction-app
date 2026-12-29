import { formatScore, toFive } from "@/modules/assessment/domain/score-display";
import { cn } from "@/shared/lib/utils";

interface Point {
  label: string;
  score: number | null;
}

/** The score of each round in a full day, out of 5. */
export function RoundProgression({ points }: { points: Point[] }) {
  const scored = points.filter(
    (p): p is Point & { score: number } => typeof p.score === "number",
  );

  if (scored.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-input bg-card text-sm text-muted-foreground">
        No rounds scored yet.
      </div>
    );
  }

  return (
    <div
      className="flex items-end gap-3 overflow-x-auto pb-2"
      role="img"
      aria-label={`Score by round: ${scored
        .map((p) => `${p.label} ${formatScore(p.score)}`)
        .join(", ")}`}
    >
      {points.map((point, index) => {
        const height =
          typeof point.score === "number"
            ? Math.round((toFive(point.score) / 5) * 128)
            : 4;

        return (
          <div
            key={`${point.label}-${index}`}
            className="flex min-w-16 flex-1 flex-col items-center gap-1.5"
          >
            <span className="text-sm font-semibold text-muted-foreground tabular-nums">
              {formatScore(point.score)}
            </span>
            <div
              className={cn(
                "w-full max-w-14 rounded-t-md",
                typeof point.score === "number" ? "bg-primary" : "bg-border",
              )}
              style={{ height: `${height}px` }}
            />
            <span className="line-clamp-2 w-full text-center text-xs leading-tight text-muted-foreground">
              {point.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
