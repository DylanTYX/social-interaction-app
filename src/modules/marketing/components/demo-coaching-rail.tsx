import {
  type DemoNote,
  type DemoReading,
  MEASURES,
  NOTES_BEFORE_ANSWERS,
} from "@/modules/marketing/domain/demo-script";
import { Sparkline } from "@/shared/components/sparkline";
import { cn } from "@/shared/lib/utils";

const NOTE_MARK: Record<DemoNote["tone"], string> = {
  good: "bg-success",
  warn: "bg-warning",
  focus: "bg-muted-foreground/40",
};

function formatMeasure(value: number | null, unit: string): string {
  if (value === null) return "—";
  return unit === "%" ? `${value}%` : `${value} ${unit}`;
}

/**
 * The demo's coaching rail. Its height is fixed so the page below doesn't move
 * as the loop plays.
 */
export function DemoCoachingRail({ readings }: { readings: DemoReading[] }) {
  const latest = readings.at(-1);
  return (
    <aside className="hidden flex-col border-l border-border md:flex md:h-95 md:overflow-hidden">
      <div className="border-b border-border px-4 py-3.5">
        <h4 className="font-display text-base font-semibold tracking-tight text-foreground">
          Live coaching
        </h4>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Notes appear after each answer.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-px border-b border-border bg-muted">
        {MEASURES.map(({ label, unit }, index) => {
          const value = latest ? latest.measures[index] : null;
          const trend = readings.map((reading) => reading.points[index]);
          return (
            <div key={label} className="bg-card p-3">
              <div className="flex min-h-9 items-start justify-between gap-2">
                <span className="pt-1 text-xs leading-4 text-muted-foreground">
                  {label}
                </span>
                <span className="font-display text-base font-semibold whitespace-nowrap text-navy tabular-nums">
                  {formatMeasure(value, unit)}
                </span>
              </div>
              {value === null ? (
                <p className="mt-2 h-7 text-[11px] leading-7 text-muted-foreground/70">
                  No answers yet
                </p>
              ) : (
                <Sparkline values={trend} label={label} className="mt-2" />
              )}
            </div>
          );
        })}
      </div>
      <p className="px-4 pt-2.5 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Notes on your last answer
      </p>
      <ul className="divide-y divide-border">
        {(latest ? latest.notes : NOTES_BEFORE_ANSWERS)
          .slice(0, 1)
          .map((note) => (
            <li key={note.title} className="px-4 py-2.5">
              <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                <span
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-[2px]",
                    NOTE_MARK[note.tone],
                  )}
                  aria-hidden
                />
                {note.title}
              </p>
              <p className="mt-1 pl-4 text-xs leading-5 text-muted-foreground">
                {note.body}
              </p>
            </li>
          ))}
      </ul>
    </aside>
  );
}
