import type {
  RoundProgress,
  TrendPoint,
} from "@/app/dashboard/analytics/_hooks/use-round-progress";
import {
  compareRecent,
  MIN_POINTS_FOR_TREND,
} from "@/modules/progress/domain/progress-insights";
import { ROUND_TYPE_LABELS } from "@/modules/rounds/domain/interview-rounds";
import { SectionCard } from "@/shared/components/section-card";
import { Badge } from "@/shared/components/ui/badge";

import { DifficultyLegend } from "./difficulty-glyph";
import { NotEnoughData } from "./not-enough-data";
import { TrendChart } from "./trend-chart";

/** The most recent sessions the chart has room for. */
const MAX_TREND_POINTS = 15;

/**
 * "Your last 5 behavioural sessions average 72%, up 6 points on the 5 before."
 */
function describeTrend(
  points: TrendPoint[],
  label: string,
): { sentence: string; change: number } {
  const comparison = compareRecent(points);
  if (!comparison) {
    return {
      sentence:
        points.length >= MIN_POINTS_FOR_TREND
          ? `Your last ${points.length} scored ${label} sessions, oldest on the left. After 8, this will say whether you are improving.`
          : `Each scored ${label} session adds a point to this chart.`,
      change: 0,
    };
  }

  const { window, recentAverage, change, difficultyShift } = comparison;
  const direction =
    change === 0
      ? `level with the ${window} before`
      : `${change > 0 ? "up" : "down"} ${Math.abs(change)} point${
          Math.abs(change) === 1 ? "" : "s"
        } on the ${window} before`;
  const caveat =
    difficultyShift === "tougher"
      ? " Your recent interviewers were more demanding, which pulls scores down."
      : difficultyShift === "gentler"
        ? " Your recent interviewers were more supportive, which lifts scores."
        : "";

  return {
    sentence: `Your last ${window} ${label} sessions average ${recentAverage}%, ${direction}.${caveat}`,
    change,
  };
}

/** Whether scores for one round type are going up. */
export function ScoreTrendCard({
  progress: { type, points },
}: {
  progress: RoundProgress;
}) {
  const label = ROUND_TYPE_LABELS[type];
  const { sentence, change } = describeTrend(points, label);
  const shown = points.slice(-MAX_TREND_POINTS);

  return (
    <SectionCard
      title="Score over time"
      description={sentence}
      action={
        change !== 0 && (
          <Badge
            variant={change > 0 ? "success" : "warning"}
            className="tabular-nums"
          >
            {change > 0 ? "+" : "−"}
            {Math.abs(change)} points
          </Badge>
        )
      }
    >
      {shown.length < MIN_POINTS_FOR_TREND ? (
        <NotEnoughData>
          {shown.length === 0
            ? `No scored ${label} sessions yet. A session is scored once it is finished with at least three answers.`
            : `You have ${shown.length} scored ${label} session${shown.length === 1 ? "" : "s"}. The chart appears once you have ${MIN_POINTS_FOR_TREND}.`}
        </NotEnoughData>
      ) : (
        <>
          <TrendChart points={shown} />
          <DifficultyLegend
            bands={(["gentle", "balanced", "demanding"] as const).filter(
              (band) => shown.some((point) => point.band === band),
            )}
          />
        </>
      )}
    </SectionCard>
  );
}
