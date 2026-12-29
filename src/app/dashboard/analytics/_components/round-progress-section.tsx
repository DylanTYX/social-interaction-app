"use client";

import { useState } from "react";

import type { RoundProgress } from "@/modules/progress/domain/round-progress";
import type { UseRubricBreakdown } from "@/modules/progress/hooks/use-rubric-breakdown";
import {
  type InterviewRoundType,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { UnderlineToggle } from "@/shared/components/underline-toggle";

import { RubricCard } from "./rubric-card";
import { ScoreTrendCard } from "./score-trend-card";

/** Progress in one round type at a time, because each is marked differently. */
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
    <div className="space-y-10">
      <UnderlineToggle
        aria-label="Type of interview"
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
    </div>
  );
}
