"use client";

import { formatScore, toFive } from "@/modules/assessment/domain/score-display";
import { describeDifficulty } from "@/modules/personas/domain/dials";
import type { TrendPoint } from "@/modules/progress/domain/round-progress";
import { useElementWidth } from "@/shared/hooks/use-element-width";

/** Until the element has been measured. */
const FALLBACK_WIDTH = 640;
const HEIGHT = 210;
const PAD = { top: 16, right: 40, bottom: 30, left: 24 };
const GRID = [1, 3, 5];

/** The most recent sessions the chart has room for. */
const MAX_POINTS = 15;

const SHORT_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

function formatShortDate(iso: string): string {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? "" : SHORT_DATE.format(time);
}

/** Scores out of 5 over time. Expects at least two points, oldest first. */
export function ScoreChart({ points: all }: { points: readonly TrendPoint[] }) {
  // Drawn at its real width: scaling a fixed one down makes the labels tiny.
  const { ref, width: measured } = useElementWidth<HTMLDivElement>();
  const width = measured > 0 ? measured : FALLBACK_WIDTH;
  const right = width - PAD.right;
  const bottom = HEIGHT - PAD.bottom;

  const points = all.slice(-MAX_POINTS);
  const step = (right - PAD.left) / (points.length - 1);
  const yAt = (level: number) =>
    bottom - ((level - 1) / 4) * (bottom - PAD.top);
  const marks = points.map((point, index) => ({
    ...point,
    x: PAD.left + index * step,
    y: yAt(toFive(point.score)),
  }));
  const first = marks[0];
  const last = marks[marks.length - 1];

  return (
    <div ref={ref} className="w-full">
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        className="h-auto w-full overflow-visible text-primary"
        role="img"
        aria-label={`Your last ${points.length} scores out of 5, oldest first: ${points.map(({ score }) => formatScore(score)).join(", ")}.`}
      >
        {GRID.map((level) => (
          <g key={level}>
            <line
              x1={PAD.left}
              x2={right}
              y1={yAt(level)}
              y2={yAt(level)}
              className="stroke-border"
            />
            <text
              x={0}
              y={yAt(level) + 4}
              className="fill-muted-foreground text-xs"
            >
              {level}
            </text>
          </g>
        ))}
        <polyline
          points={marks.map(({ x, y }) => `${x},${y}`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {marks.map((mark) => (
          <g key={mark.id} className="group">
            <title>
              {`${formatScore(mark.score)} out of 5. ${mark.title}, ${formatShortDate(mark.createdAt)}. ${describeDifficulty(mark)}.`}
            </title>
            {/* Easier to point at than the mark itself. */}
            <rect
              x={mark.x - step / 2}
              y={0}
              width={step}
              height={bottom}
              fill="transparent"
            />
            <circle
              cx={mark.x}
              cy={mark.y}
              r={mark === last ? 5.5 : 4}
              fill={mark === last ? "currentColor" : "white"}
              stroke={mark === last ? "white" : "currentColor"}
              strokeWidth={2}
              className="group-hover:fill-primary"
            />
          </g>
        ))}
        <text
          x={last.x + 10}
          y={last.y - 8}
          className="fill-foreground text-sm font-semibold tabular-nums"
        >
          {formatScore(last.score)}
        </text>
        <text
          x={PAD.left}
          y={HEIGHT - 8}
          className="fill-muted-foreground text-xs"
        >
          {formatShortDate(first.createdAt)}
        </text>
        <text
          x={right}
          y={HEIGHT - 8}
          textAnchor="end"
          className="fill-muted-foreground text-xs"
        >
          {formatShortDate(last.createdAt)}
        </text>
      </svg>
    </div>
  );
}
