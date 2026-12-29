import { cn } from "@/shared/lib/utils";

interface Point {
  label: string;
  score: number | null;
}

/** Score progression across the rounds of an interview loop. */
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
        .map((p) => `${p.label} ${p.score}`)
        .join(", ")}`}
    >
      {points.map((point, index) => {
        const height =
          typeof point.score === "number"
            ? Math.max(4, Math.round((point.score / 100) * 128))
            : 4;

        return (
          <div
            key={`${point.label}-${index}`}
            className="flex min-w-16 flex-1 flex-col items-center gap-1.5"
          >
            <span className="text-sm font-semibold text-muted-foreground tabular-nums">
              {point.score ?? "—"}
            </span>
            <div
              className={cn(
                "w-full rounded-t-md",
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
