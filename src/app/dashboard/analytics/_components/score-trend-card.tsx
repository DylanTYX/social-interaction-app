import {
  formatScore,
  formatScoreChange,
} from "@/modules/assessment/domain/score-display";
import { NotEnoughData } from "@/modules/progress/components/not-enough-data";
import { ScoreChart } from "@/modules/progress/components/score-chart";
import {
  compareRecent,
  MIN_ANSWERS_TO_COMPARE,
  MIN_POINTS_FOR_TREND,
} from "@/modules/progress/domain/progress-insights";
import type {
  RoundProgress,
  TrendPoint,
} from "@/modules/progress/domain/round-progress";
import { PageSection } from "@/shared/components/page-section";

const DIFFICULTY_CAVEATS = {
  tougher:
    " Your recent interviewers were more demanding, which can pull scores down.",
  gentler: " Your recent interviewers were gentler, which can lift scores.",
};

/** "Your last 5 average 3.6, +0.3 on the 5 before." */
function describeTrend(points: readonly TrendPoint[]): string {
  const comparison = compareRecent(points);
  if (!comparison) {
    return `After ${MIN_ANSWERS_TO_COMPARE} interviews, this says whether you are improving.`;
  }
  const { window, recentAverage, change, difficultyShift } = comparison;
  const difference = formatScoreChange(change);
  const movement =
    difference === "0.0"
      ? `level with the ${window} before`
      : `${difference} on the ${window} before`;
  const caveat = difficultyShift ? DIFFICULTY_CAVEATS[difficultyShift] : "";
  return `Your last ${window} average ${formatScore(recentAverage)}, ${movement}.${caveat}`;
}

/** Whether scores for one round type are going up. */
export function ScoreTrendCard({
  progress: { points },
}: {
  progress: RoundProgress;
}) {
  return (
    <PageSection
      title="Scores over time"
      description={describeTrend(points)}
      divided={false}
    >
      {points.length < MIN_POINTS_FOR_TREND ? (
        <NotEnoughData>
          {points.length === 0
            ? "No scored interviews of this type yet. Answer at least three questions to get a score."
            : `You have ${points.length}. The chart appears once you have ${MIN_POINTS_FOR_TREND}.`}
        </NotEnoughData>
      ) : (
        <ScoreChart points={points} />
      )}
    </PageSection>
  );
}
