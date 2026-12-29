import { cn } from "@/shared/lib/utils";

const WIDTH = 84;
const HEIGHT = 26;
const GRID_LINES = [0, HEIGHT / 2, HEIGHT];

interface SparklineProps {
  /** Points on a 0-100 scale, oldest first. */
  values: number[];
  label: string;
  className?: string;
}

function buildPath(values: number[]): string {
  const stepX = values.length > 1 ? WIDTH / (values.length - 1) : 0;
  return values
    .map((value, index) => {
      const share = Math.min(100, Math.max(0, value)) / 100;
      const command = index === 0 ? "M" : "L";
      return `${command}${(index * stepX).toFixed(2)},${(HEIGHT * (1 - share)).toFixed(2)}`;
    })
    .join(" ");
}

/** A small trend line for a metric tile. */
export function Sparkline({ values, label, className }: SparklineProps) {
  return (
    <svg
      data-slot="sparkline"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={cn("h-7 w-full text-primary", className)}
      role="img"
      aria-label={`${label} trend`}
    >
      {GRID_LINES.map((y) => (
        <line
          key={y}
          x1={0}
          y1={y}
          x2={WIDTH}
          y2={y}
          className="stroke-border"
          strokeWidth={1}
        />
      ))}
      <path
        d={buildPath(values)}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
