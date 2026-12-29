import { NotEnoughData } from "@/modules/progress/components/not-enough-data";
import { ScoreChart } from "@/modules/progress/components/score-chart";
import {
  compareRecent,
  MIN_POINTS_FOR_TREND,
} from "@/modules/progress/domain/progress-insights";
import type { RoundProgress } from "@/modules/progress/domain/round-progress";
import { roundTypeInText } from "@/modules/rounds/domain/interview-rounds";
import { SectionHeader } from "@/shared/components/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";

function headline({ type, points }: RoundProgress): string {
  const label = roundTypeInText(type);
  const change = compareRecent(points)?.change ?? 0;
  if (change > 0) return `Your ${label} scores are rising`;
  return `Your ${label} scores`;
}

/** Scores in the round type practised most. */
export function ScoreTrend({
  progress,
  isLoading,
}: {
  progress: RoundProgress | undefined;
  isLoading: boolean;
}) {
  const points = progress?.points ?? [];
  const missing = MIN_POINTS_FOR_TREND - points.length;

  return (
    <section className="min-w-0 space-y-4" data-tour="progress">
      <SectionHeader
        title={progress ? headline(progress) : "Your scores"}
        link={{ label: "See progress", href: "/dashboard/analytics" }}
      />
      {isLoading ? (
        <Skeleton className="h-52 rounded-xl" />
      ) : missing <= 0 ? (
        <ScoreChart points={points} />
      ) : (
        <NotEnoughData>
          {missing === 1
            ? "One more scored interview of the same type and your chart starts here."
            : `Your chart starts after ${MIN_POINTS_FOR_TREND} scored interviews of the same type. ${missing} to go.`}
        </NotEnoughData>
      )}
    </section>
  );
}
