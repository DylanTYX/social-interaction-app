import { DimensionRadar } from "@/modules/assessment/components/dimension-radar";
import {
  type CriterionAverage,
  MIN_ANSWERS_TO_COMPARE,
  MIN_ANSWERS_TO_NAME_WEAKEST,
  type RoundBreakdown,
} from "@/modules/progress/domain/progress-insights";
import type { UseRubricBreakdown } from "@/modules/progress/hooks/use-rubric-breakdown";
import {
  type InterviewRoundType,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { ProgressBar } from "@/shared/components/progress-bar";
import { SectionCard } from "@/shared/components/section-card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

import { NotEnoughData } from "./not-enough-data";

/** "+1.2", "−0.8" out of 10, or "No change". */
function formatTenthsChange(change: number): string {
  if (change === 0) return "No change";
  return change > 0
    ? `+${change.toFixed(1)}`
    : `−${Math.abs(change).toFixed(1)}`;
}

function describeRubric(
  label: string,
  breakdown: RoundBreakdown | undefined,
): string {
  if (breakdown?.weakest) {
    return `${breakdown.weakest.label} is your weakest part: ${breakdown.weakest.advice}.`;
  }
  if (breakdown && breakdown.answers > 0) {
    return `Across ${breakdown.answers} ${label} answer${breakdown.answers === 1 ? "" : "s"}. Your weakest part is named once you have ${MIN_ANSWERS_TO_NAME_WEAKEST} answers and one part is clearly lowest.`;
  }
  return `No scored ${label} answers yet.`;
}

function RubricRadar({
  criteria,
  comparing,
}: {
  criteria: CriterionAverage[];
  comparing: boolean;
}) {
  return (
    <div>
      <DimensionRadar
        axes={criteria.map(({ label, average }) => ({ label, value: average }))}
        earlier={
          comparing ? criteria.map((criterion) => criterion.earlier) : null
        }
        className="mx-auto h-auto w-full max-w-96"
      />
      {comparing && (
        <ul className="mt-1 flex justify-center gap-x-5 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-primary" aria-hidden />
            All answers
          </li>
          <li className="flex items-center gap-1.5">
            <span
              className="h-0 w-4 border-t-[1.5px] border-dashed border-input"
              aria-hidden
            />
            Older half
          </li>
        </ul>
      )}
    </div>
  );
}

const COLUMNS =
  "grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)_2.5rem_4rem] items-center gap-x-4";

function CriterionRow({
  criterion: { label, average, change },
  isWeakest,
}: {
  criterion: CriterionAverage;
  isWeakest: boolean;
}) {
  return (
    <li className={cn(COLUMNS, "py-2.5")}>
      <span className="truncate text-sm font-medium text-foreground">
        {label}
      </span>
      <ProgressBar
        percent={average * 10}
        tone={isWeakest ? "warning" : "primary"}
      />
      <span
        className={cn(
          "text-right font-display text-base font-bold tabular-nums",
          isWeakest ? "text-warning-emphasis" : "text-navy",
        )}
      >
        {average.toFixed(1)}
      </span>
      <span
        className={cn(
          "text-right text-xs tabular-nums",
          !change
            ? "text-muted-foreground/70"
            : change > 0
              ? "text-success-emphasis"
              : "text-warning-emphasis",
        )}
      >
        {change === null ? "—" : formatTenthsChange(change)}
      </span>
    </li>
  );
}

/** The rubric for one round type: its shape as a radar, its numbers as a list. */
export function RubricCard({
  type,
  breakdown,
  status,
  onRetry,
}: {
  type: InterviewRoundType;
  breakdown: RoundBreakdown | undefined;
  status: UseRubricBreakdown["status"];
  onRetry: () => void;
}) {
  const label = ROUND_TYPE_LABELS[type];
  const criteria = breakdown?.criteria ?? [];
  const comparing = criteria.some((criterion) => criterion.change !== null);

  const renderBody = () => {
    if (status === "loading") return <Skeleton className="h-64 rounded-xl" />;
    if (status === "error") {
      return (
        <ErrorStateCard
          title="Couldn't load your answer scores"
          onRetry={onRetry}
        />
      );
    }
    if (!breakdown || criteria.length === 0) {
      return (
        <NotEnoughData>
          Answer a few {label} questions to see which part of the rubric needs
          work.
        </NotEnoughData>
      );
    }
    return (
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <RubricRadar criteria={criteria} comparing={comparing} />
        <div>
          <div className={cn(COLUMNS, "pb-2")}>
            <span className={PANEL_LABEL}>Part</span>
            <span className={PANEL_LABEL}>Average /10</span>
            <span />
            <span className={cn(PANEL_LABEL, "text-right")}>Change</span>
          </div>
          <ul className="divide-y divide-border border-t border-border">
            {criteria.map((criterion) => (
              <CriterionRow
                key={criterion.key}
                criterion={criterion}
                isWeakest={breakdown.weakest?.key === criterion.key}
              />
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            {comparing
              ? `Your last ${breakdown.answers} ${label} answers. Change compares the newer half with the older half.`
              : `Your last ${breakdown.answers} ${label} answer${breakdown.answers === 1 ? "" : "s"}. Change appears once you have ${MIN_ANSWERS_TO_COMPARE}.`}
          </p>
        </div>
      </div>
    );
  };

  return (
    <SectionCard
      title={isTechnicalRound(type) ? "Technical rubric" : "STAR structure"}
      description={
        status === "ready"
          ? describeRubric(label, breakdown)
          : `How your ${label} answers score on each part of the rubric.`
      }
    >
      {renderBody()}
    </SectionCard>
  );
}
