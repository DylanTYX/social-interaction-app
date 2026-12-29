"use client";

import type { TrendPoint } from "@/app/dashboard/analytics/_hooks/use-round-progress";
import { mean } from "@/modules/progress/domain/progress-insights";
import { useElementWidth } from "@/shared/hooks/use-element-width";

import { DIFFICULTY_LABELS, DifficultyGlyph } from "./difficulty-glyph";

/** Until the element has been measured. */
const FALLBACK_WIDTH = 760;

const SHORT_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

function formatShortDate(iso: string): string {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? "" : SHORT_DATE.format(time);
}

/** Scores of one round type over time, oldest first. */
export function TrendChart({ points }: { points: TrendPoint[] }) {
  // Drawn at its real width: scaling a fixed one down makes the labels tiny.
  const { ref, width: measured } = useElementWidth<HTMLDivElement>();
  const width = measured > 0 ? measured : FALLBACK_WIDTH;
  const height = 230;
  const pad = { top: 22, right: 64, bottom: 30, left: 34 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const y = (value: number) => pad.top + innerH - (value / 100) * innerH;
  const x = (index: number) =>
    pad.left +
    (points.length === 1 ? innerW / 2 : (index * innerW) / (points.length - 1));

  const coords = points.map((point, index) => ({
    ...point,
    cx: x(index),
    cy: y(point.score),
  }));
  const linePath = coords
    .map((c, index) => `${index === 0 ? "M" : "L"} ${c.cx} ${c.cy}`)
    .join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1].cx} ${
    pad.top + innerH
  } L ${coords[0].cx} ${pad.top + innerH} Z`;

  const average = mean(points.map((point) => point.score));
  const first = coords[0];
  const last = coords[coords.length - 1];

  return (
    <div ref={ref} className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full text-primary"
        role="img"
        aria-label={`${points.length} scored sessions, from ${Math.round(
          first.score,
        )}% to ${Math.round(last.score)}%, averaging ${Math.round(average)}%.`}
      >
        {[0, 25, 50, 75, 100].map((value) => (
          <g key={value}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(value)}
              y2={y(value)}
              className="stroke-border"
              strokeWidth={1}
            />
            <text
              x={pad.left - 8}
              y={y(value) + 4}
              textAnchor="end"
              fontSize="10"
              className="fill-muted-foreground"
            >
              {value}
            </text>
          </g>
        ))}
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={y(average)}
          y2={y(average)}
          className="stroke-muted-foreground"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
        <text
          x={width - pad.right + 8}
          y={y(average) + 4}
          fontSize="10"
          className="fill-muted-foreground"
        >
          Avg {Math.round(average)}
        </text>
        <path d={areaPath} fill="currentColor" fillOpacity={0.08} />
        <path
          d={linePath}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {coords.map((c, index) => (
          <g key={c.id}>
            <DifficultyGlyph
              band={c.band}
              cx={c.cx}
              cy={c.cy}
              r={index === coords.length - 1 ? 5 : 4}
            />
            <title>{`${c.title} · ${formatShortDate(c.createdAt)} · ${Math.round(c.score)}% · ${DIFFICULTY_LABELS[c.band]}`}</title>
          </g>
        ))}
        <text
          x={last.cx}
          y={last.cy - 12}
          textAnchor="end"
          fontSize="13"
          fontWeight="700"
          className="fill-navy"
        >
          {Math.round(last.score)}%
        </text>
        <text
          x={first.cx}
          y={height - 8}
          textAnchor="start"
          fontSize="10"
          className="fill-muted-foreground"
        >
          {formatShortDate(first.createdAt)}
        </text>
        <text
          x={last.cx}
          y={height - 8}
          textAnchor="end"
          fontSize="10"
          className="fill-muted-foreground"
        >
          {formatShortDate(last.createdAt)}
        </text>
      </svg>
    </div>
  );
}
