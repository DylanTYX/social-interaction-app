import {
  MIN_ANSWERS_TO_NAME_WEAKEST,
  type MissingItem,
  type RoundBreakdown,
} from "@/modules/progress/domain/progress-insights";
import type { UseRubricBreakdown } from "@/modules/progress/hooks/use-rubric-breakdown";
import {
  type InterviewRoundType,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { ProgressBar } from "@/shared/components/progress-bar";
import { SectionCard } from "@/shared/components/section-card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

import { NotEnoughData } from "./not-enough-data";

function describeMissing(label: string, missing: MissingItem[]): string {
  const judged = Math.max(0, ...missing.map((item) => item.checked));
  if (judged === 0) {
    return `What the AI found missing when it scored your ${label} answers.`;
  }
  const answers = `${judged} ${label} answer${judged === 1 ? "" : "s"}`;
  const top = missing.find((item) => item.answers > 0);
  if (!top) return `Nothing was consistently missing across ${answers}.`;
  return judged >= MIN_ANSWERS_TO_NAME_WEAKEST
    ? `Most often: ${top.label.toLowerCase()}, in ${top.answers} of ${top.checked} answers. Try to ${top.advice}.`
    : `Across ${answers} so far. A pattern is named once you have ${MIN_ANSWERS_TO_NAME_WEAKEST}.`;
}

function MissingRow({
  item: { label, advice, answers, checked },
}: {
  item: MissingItem;
}) {
  return (
    <li title={`Try to ${advice}.`}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span
          className={cn(
            "truncate",
            answers > 0
              ? "font-medium text-foreground"
              : "text-muted-foreground",
          )}
        >
          {label}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {answers} of {checked}
        </span>
      </div>
      <ProgressBar
        percent={checked ? (answers / checked) * 100 : 0}
        className="mt-1.5 h-1.5"
      />
    </li>
  );
}

/** What answers of one round type most often lacked. */
export function MissingCard({
  type,
  breakdown,
  status,
}: {
  type: InterviewRoundType;
  breakdown: RoundBreakdown | undefined;
  status: UseRubricBreakdown["status"];
}) {
  const label = ROUND_TYPE_LABELS[type];
  const missing = breakdown?.missing ?? [];
  const notes = breakdown?.notes ?? [];

  const renderBody = () => {
    if (status === "loading") return <Skeleton className="h-40 rounded-xl" />;
    // The rubric card above already shows the error.
    if (status === "error") return null;
    if (missing.length === 0) {
      return (
        <NotEnoughData>
          Answer a few {label} questions to see what your answers tend to leave
          out.
        </NotEnoughData>
      );
    }
    return (
      <>
        <div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <ul className="grid grid-cols-1 content-start gap-x-8 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {missing.map((item) => (
              <MissingRow key={item.id} item={item} />
            ))}
          </ul>
          {notes.length > 0 && (
            <section className="lg:border-l lg:border-border lg:pl-10">
              <h3 className={PANEL_LABEL}>From your latest answers</h3>
              <ul className="mt-3 space-y-2.5">
                {notes.map((note) => (
                  <li
                    key={note}
                    className="border-l-2 border-border pl-3 text-sm leading-relaxed text-muted-foreground"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Judged by the AI from each answer as it was scored, so treat the
          counts as a guide.
        </p>
      </>
    );
  };

  return (
    <SectionCard
      title="What your answers lacked"
      description={describeMissing(label, status === "ready" ? missing : [])}
    >
      {renderBody()}
    </SectionCard>
  );
}
