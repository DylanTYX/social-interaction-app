"use client";

import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";

interface RadarAxis {
  label: string;
  /** 0–10, outward = better. */
  value: number;
}

type PartialAnalysis = Partial<AnalysisResult>;

interface AxisSource {
  label: string;
  read: (analysis: PartialAnalysis) => unknown;
  /** Scored 0 for best, so flipped to grow outward like the others. */
  inverted?: boolean;
}

const TECHNICAL_AXES: AxisSource[] = [
  { label: "Framing", read: (a) => a.technicalScores?.problemFraming },
  { label: "Approach", read: (a) => a.technicalScores?.approach },
  { label: "Correctness", read: (a) => a.technicalScores?.correctness },
  { label: "Complexity", read: (a) => a.technicalScores?.complexity },
  { label: "Communication", read: (a) => a.technicalScores?.communication },
  { label: "Edge cases", read: (a) => a.technicalScores?.edgeCases },
  { label: "Code quality", read: (a) => a.technicalScores?.codeQuality },
];

const BEHAVIOURAL_AXES: AxisSource[] = [
  { label: "Situation", read: (a) => a.starAnalysis?.situation?.quality },
  { label: "Task", read: (a) => a.starAnalysis?.task?.quality },
  { label: "Action", read: (a) => a.starAnalysis?.action?.quality },
  { label: "Result", read: (a) => a.starAnalysis?.result?.quality },
  {
    label: "Specificity",
    read: (a) => a.specificityMetrics?.vaguenessScore,
    inverted: true,
  },
  { label: "Clarity", read: (a) => a.confidenceIndicators?.clarity },
];

/**
 * Axes for one round, averaged across its scored turns. An axis nothing was
 * scored on is left out, because a zero would read as a terrible answer.
 */
export function buildRadarAxes(
  analyses: PartialAnalysis[],
  technical: boolean,
): RadarAxis[] | null {
  const sources = technical ? TECHNICAL_AXES : BEHAVIOURAL_AXES;
  const axes = sources.flatMap(({ label, read, inverted }) => {
    const scores = analyses
      .map(read)
      .filter((value) => typeof value === "number" && Number.isFinite(value))
      .map((value) => Math.max(0, Math.min(10, value as number)));
    if (scores.length === 0) return [];
    const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    return [{ label, value: inverted ? 10 - mean : mean }];
  });
  return axes.length > 0 ? axes : null;
}

const SIZE = 360;
const CENTER = SIZE / 2;
/** Leaves room for the labels outside the outer ring. */
const RADIUS = 108;
const RINGS = [2.5, 5, 7.5, 10];

function pointFor(
  index: number,
  total: number,
  value: number,
): [number, number] {
  // From 12 o'clock, clockwise.
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  const r = (value / 10) * RADIUS;
  return [CENTER + r * Math.cos(angle), CENTER + r * Math.sin(angle)];
}

function polygonPoints(
  total: number,
  valueAt: (index: number) => number,
): string {
  return Array.from({ length: total }, (_, index) =>
    pointFor(index, total, valueAt(index)).join(","),
  ).join(" ");
}

export function DimensionRadar({
  axes,
  earlier,
  className,
}: {
  axes: RadarAxis[];
  /** The same axes over an earlier period, aligned by index. */
  earlier?: ReadonlyArray<number | null> | null;
  className?: string;
}) {
  const total = axes.length;
  if (total < 3) return null;
  const earlierValues =
    earlier &&
    earlier.length === total &&
    earlier.every((value): value is number => typeof value === "number")
      ? earlier
      : null;

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      // Edge labels ("Specificity") run past the viewBox on narrow screens.
      style={{ overflow: "visible" }}
      className={className ?? "mx-auto h-auto w-full max-w-sm"}
      role="img"
      aria-label={`Dimension profile: ${axes
        .map((axis) => `${axis.label} ${axis.value.toFixed(1)} out of 10`)
        .join(", ")}`}
    >
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          points={polygonPoints(total, () => ring)}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={1}
        />
      ))}
      {axes.map((axis, index) => {
        const [x, y] = pointFor(index, total, 10);
        return (
          <line
            key={axis.label}
            x1={CENTER}
            y1={CENTER}
            x2={x}
            y2={y}
            stroke="var(--color-border)"
            strokeWidth={1}
          />
        );
      })}

      {earlierValues && (
        <polygon
          points={polygonPoints(total, (index) => earlierValues[index])}
          fill="none"
          className="stroke-muted-foreground"
          strokeWidth={1.5}
          strokeDasharray="4 3"
          strokeLinejoin="round"
        />
      )}

      <polygon
        points={polygonPoints(total, (index) => axes[index].value)}
        fill="var(--color-primary)"
        fillOpacity={0.12}
        stroke="var(--color-primary)"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {axes.map((axis, index) => {
        const [x, y] = pointFor(index, total, axis.value);
        return (
          <circle
            key={axis.label}
            cx={x}
            cy={y}
            r={3.5}
            fill="var(--color-primary)"
          >
            <title>{`${axis.label}: ${axis.value.toFixed(1)}/10`}</title>
          </circle>
        );
      })}

      {axes.map((axis, index) => {
        const [x] = pointFor(index, total, 10);
        const dx = x - CENTER;
        const anchor = Math.abs(dx) < 12 ? "middle" : dx > 0 ? "start" : "end";
        const [lx, ly] = pointFor(index, total, 11.8);
        return (
          <text
            key={axis.label}
            x={lx}
            y={ly}
            textAnchor={anchor}
            dominantBaseline="middle"
            className="fill-muted-foreground"
            fontSize={11}
          >
            {axis.label}{" "}
            <tspan className="fill-foreground" fontWeight={600}>
              {axis.value.toFixed(1)}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}
