import { CriterionList } from "@/modules/assessment/components/criterion-list";
import { NotEnoughData } from "@/modules/progress/components/not-enough-data";
import {
  type CriterionProgress,
  MIN_ANSWERS_TO_COMPARE,
  MIN_ANSWERS_TO_NAME_WEAKEST,
  type RoundBreakdown,
} from "@/modules/progress/domain/progress-insights";
import type { UseRubricBreakdown } from "@/modules/progress/hooks/use-rubric-breakdown";
import {
  type InterviewRoundType,
  roundTypeInText,
} from "@/modules/rounds/domain/interview-rounds";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { PageSection } from "@/shared/components/page-section";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

function describe(breakdown: RoundBreakdown | undefined): string {
  if (breakdown?.weakest) {
    const { label, advice } = breakdown.weakest;
    return `“${label}” is your lowest. Next time, ${advice}.`;
  }
  return `Your lowest part is named after ${MIN_ANSWERS_TO_NAME_WEAKEST} answers, once one is clearly behind.`;
}

function describeMissed({
  missed,
  answers,
}: CriterionProgress): string | undefined {
  if (missed === 0) return undefined;
  return `Missing or thin in ${missed} of ${answers} answer${answers === 1 ? "" : "s"}`;
}

function Change({ change }: { change: number | null }) {
  if (change === null || change === 0) {
    return <span className="text-muted-foreground">{change ?? "—"}</span>;
  }
  return (
    <span
      className={cn(
        change > 0 ? "text-success-emphasis" : "text-warning-emphasis",
      )}
    >
      {change > 0 ? "+" : "−"}
      {Math.abs(change).toFixed(1)}
    </span>
  );
}

/** The parts of the score for one round type, and what keeps being missed. */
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
  const label = roundTypeInText(type);

  const renderBody = () => {
    if (status === "loading") return <Skeleton className="h-64 rounded-xl" />;
    if (status === "error") {
      return (
        <ErrorStateCard title="Couldn't load your marks" onRetry={onRetry} />
      );
    }
    if (!breakdown || breakdown.criteria.length === 0) {
      return (
        <NotEnoughData>
          Answer a few {label} questions to see which part needs work.
        </NotEnoughData>
      );
    }
    const { criteria, weakest, answers, notes } = breakdown;
    const isComparing = criteria.some(({ change }) => change !== null);
    return (
      <div className="space-y-6">
        <div>
          <CriterionList
            criteria={criteria.map((criterion) => ({
              ...criterion,
              note: describeMissed(criterion),
              detail: isComparing ? (
                <Change change={criterion.change} />
              ) : undefined,
            }))}
            weakestKey={weakest?.key}
          />
          <p className="mt-3 text-sm text-muted-foreground">
            From your last {answers} answer{answers === 1 ? "" : "s"}.{" "}
            {isComparing
              ? "The change is your newer half against your older half."
              : `Changes appear after ${MIN_ANSWERS_TO_COMPARE}.`}
          </p>
        </div>
        {notes.length > 0 && (
          <div>
            <h3 className="font-medium text-foreground">
              Noted in your latest answers
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-muted-foreground marker:text-input">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  return (
    <PageSection
      title="What your scores are made of"
      description={status === "ready" ? describe(breakdown) : undefined}
    >
      {renderBody()}
    </PageSection>
  );
}
