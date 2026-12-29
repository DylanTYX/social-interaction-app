import type { DifficultyBand } from "@/modules/assessment/domain/interview-difficulty";

export const DIFFICULTY_LABELS: Record<DifficultyBand, string> = {
  gentle: "Supportive interviewer",
  balanced: "Balanced interviewer",
  demanding: "Demanding interviewer",
};

/** How a chart point is drawn for each interviewer difficulty. */
export function DifficultyGlyph({
  band,
  cx,
  cy,
  r,
}: {
  band: DifficultyBand;
  cx: number;
  cy: number;
  r: number;
}) {
  if (band === "demanding") {
    const d = r * 1.35;
    return (
      <path
        d={`M ${cx} ${cy - d} L ${cx + d} ${cy} L ${cx} ${cy + d} L ${cx - d} ${cy} Z`}
        fill="currentColor"
        className="stroke-white"
        strokeWidth={1.5}
      />
    );
  }
  const hollow = band === "gentle";
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill={hollow ? "white" : "currentColor"}
      stroke={hollow ? "currentColor" : "white"}
      strokeWidth={hollow ? 2 : 1.5}
    />
  );
}

/** The key to the glyphs, for the bands a chart shows. */
export function DifficultyLegend({ bands }: { bands: DifficultyBand[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
      {bands.map((band) => (
        <li key={band} className="flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="h-3 w-3 text-primary" aria-hidden>
            <DifficultyGlyph band={band} cx={6} cy={6} r={4} />
          </svg>
          {DIFFICULTY_LABELS[band]}
        </li>
      ))}
    </ul>
  );
}
