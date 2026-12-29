"use client";

import {
  type InterviewRoundType,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";
import { ChoiceCard, ChoiceCards } from "@/shared/components/ui/choice-cards";

import { SetupQuestion } from "./setup-question";

/** The most common first. */
const SHOWN_TYPES: InterviewRoundType[] = [
  "behavioral",
  "screening",
  "technical_swe",
  "system_design",
  "cs_fundamentals",
  "hr",
];

/** Which kind of interview to practise. */
export function RoundTypeSection({
  value,
  onChange,
}: {
  value: InterviewRoundType;
  onChange: (type: InterviewRoundType) => void;
}) {
  return (
    <SetupQuestion title="Which kind of interview?" id="setup-kind">
      <ChoiceCards
        aria-labelledby="setup-kind"
        value={value}
        onValueChange={(type) => onChange(type as InterviewRoundType)}
        className="grid-cols-2 sm:grid-cols-3"
      >
        {SHOWN_TYPES.map((type) => (
          <ChoiceCard key={type} value={type}>
            <span className="block text-sm font-medium text-foreground">
              {ROUND_TYPE_LABELS[type]}
            </span>
            <span className="mt-1 hidden text-sm text-muted-foreground sm:block">
              {ROUND_TYPE_SPECS[type].hint}
            </span>
          </ChoiceCard>
        ))}
      </ChoiceCards>
    </SetupQuestion>
  );
}
