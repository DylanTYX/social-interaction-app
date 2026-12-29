"use client";

import { useState } from "react";

import type { RoundProgress } from "@/app/dashboard/analytics/_hooks/use-round-progress";
import type { UseRubricBreakdown } from "@/modules/progress/hooks/use-rubric-breakdown";
import {
  type InterviewRoundType,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { SectionHeader } from "@/shared/components/page-header";
import { UnderlineToggle } from "@/shared/components/underline-toggle";

import { MissingCard } from "./missing-card";
import { RubricCard } from "./rubric-card";
import { ScoreTrendCard } from "./score-trend-card";

/** Progress in one round type at a time, because each has its own rubric. */
export function RoundProgressSection({
  rounds,
  rubricStatus,
  onRetryRubric,
}: {
  /** Most practised first; the first is shown until another is chosen. */
  rounds: RoundProgress[];
  rubricStatus: UseRubricBreakdown["status"];
  onRetryRubric: () => void;
}) {
  const [chosen, setChosen] = useState<InterviewRoundType | null>(null);
  const active = rounds.find((round) => round.type === chosen) ?? rounds[0];
  if (!active) return null;

  return (
    <section className="space-y-4" aria-labelledby="progress-heading">
      <div>
        <SectionHeader id="progress-heading" title="Progress by round type" />
        <p className="mt-1 text-sm text-muted-foreground">
          Each round type has its own rubric, so each is tracked on its own.
        </p>
      </div>

      <UnderlineToggle
        aria-label="Round type"
        value={active.type}
        onValueChange={setChosen}
        options={rounds.map(({ type, points }) => ({
          value: type,
          label: ROUND_TYPE_LABELS[type],
          detail: points.length,
        }))}
      />

      <ScoreTrendCard progress={active} />
      <RubricCard
        type={active.type}
        breakdown={active.breakdown}
        status={rubricStatus}
        onRetry={onRetryRubric}
      />
      <MissingCard
        type={active.type}
        breakdown={active.breakdown}
        status={rubricStatus}
      />
    </section>
  );
}
