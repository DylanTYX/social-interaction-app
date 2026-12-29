"use client";

import { Plus, X } from "lucide-react";

import type { PersonaLibraryEntry } from "@/modules/personas/domain/persona-library";
import {
  appendRoundToLoop,
  changeRoundType,
  type InterviewLoopConfig,
  type InterviewRoundConfig,
  type InterviewRoundType,
  removeRoundFromLoop,
  ROUND_TYPE_LABELS,
  ROUND_TYPES,
} from "@/modules/rounds/domain/interview-rounds";
import { Button } from "@/shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";

import { SetupQuestion } from "./setup-question";

const MAX_ROUNDS = 6;
/** The interviewer chosen for the whole day. */
const SAME_INTERVIEWER = "same";

/** The rounds of a full day, in order. */
export function FullDaySection({
  loop,
  personas,
  personaName,
  onChange,
  onLeave,
}: {
  loop: InterviewLoopConfig;
  personas: readonly PersonaLibraryEntry[];
  /** Who runs the first round, and any without their own interviewer. */
  personaName: string;
  onChange: (loop: InterviewLoopConfig) => void;
  /** Go back to a single interview. */
  onLeave: () => void;
}) {
  const updateRound = (index: number, round: InterviewRoundConfig) =>
    onChange({
      ...loop,
      rounds: loop.rounds.map((current, i) => (i === index ? round : current)),
    });

  return (
    <SetupQuestion
      title="Your interview day"
      id="setup-day"
      action={
        <Button type="button" variant="link" size="inline" onClick={onLeave}>
          Back to one interview
        </Button>
      }
    >
      <ol
        aria-labelledby="setup-day"
        className="divide-y divide-border rounded-xl border border-border bg-card"
      >
        {loop.rounds.map((round, index) => (
          <li
            key={round.id}
            className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-3 sm:grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)_auto] sm:p-4"
          >
            <span className="text-center text-sm font-medium text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <Select
              value={round.type}
              onValueChange={(type) =>
                updateRound(
                  index,
                  changeRoundType(round, type as InterviewRoundType),
                )
              }
            >
              <SelectTrigger
                className="w-full"
                aria-label={`Kind of interview for round ${index + 1}`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROUND_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {ROUND_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {index === 0 ? (
              <p className="col-start-2 row-start-2 truncate px-3 text-sm text-muted-foreground sm:col-start-3 sm:row-start-1">
                {personaName}
              </p>
            ) : (
              <Select
                value={round.personaLibraryId ?? SAME_INTERVIEWER}
                onValueChange={(id) =>
                  updateRound(index, {
                    ...round,
                    personaLibraryId: id === SAME_INTERVIEWER ? undefined : id,
                  })
                }
              >
                <SelectTrigger
                  className="col-start-2 row-start-2 w-full sm:col-start-3 sm:row-start-1"
                  aria-label={`Interviewer for round ${index + 1}`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SAME_INTERVIEWER}>
                    {personaName}
                  </SelectItem>
                  {personas
                    .filter(({ config }) => config.name !== personaName)
                    .map(({ id, config }) => (
                      <SelectItem key={id} value={id}>
                        {config.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => onChange(removeRoundFromLoop(loop, index))}
              // A day has at least two rounds; one is a single interview.
              disabled={loop.rounds.length <= 2}
              aria-label={`Remove round ${index + 1}`}
              className="col-start-3 row-start-1 text-muted-foreground sm:col-start-4"
            >
              <X />
            </Button>
          </li>
        ))}
      </ol>
      {loop.rounds.length < MAX_ROUNDS && (
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange(appendRoundToLoop(loop, "behavioral"))}
          className="mt-3"
        >
          <Plus />
          Add a round
        </Button>
      )}
    </SetupQuestion>
  );
}
