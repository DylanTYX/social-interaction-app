"use client";

import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";

import type { PersonaLibraryEntry } from "@/modules/personas/domain/persona-library";
import { RoundTag } from "@/modules/rounds/components/round-tag";
import {
  appendRoundToLoop,
  createLoopFromTemplate,
  type InterviewLoopConfig,
  type InterviewRoundConfig,
  removeRoundFromLoop,
  SINGLE_ROUND,
  suggestLoopFromJobDescription,
} from "@/modules/rounds/domain/interview-rounds";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import { ConfirmDeleteDialog } from "@/shared/components/confirm-delete-dialog";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Button } from "@/shared/components/ui/button";

import { RoundCard } from "./round-card";

/** Shorter than this, a job description says too little to suggest rounds from. */
const MIN_SUGGESTION_CHARS = 80;

const PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  build: (mode: PracticeMode) => InterviewLoopConfig;
}> = [
  {
    id: "single",
    label: "One round",
    build: (mode) => createLoopFromTemplate("single", mode),
  },
  {
    id: "custom",
    label: "Screen + behavioural",
    build: (mode) => createLoopFromTemplate("custom", mode),
  },
  {
    id: "swe",
    label: "Full SWE loop",
    build: (mode) => suggestLoopFromJobDescription("software engineer", mode),
  },
];

/** Whether starting from a preset would discard something the user set up. */
function isCustomised(value: InterviewLoopConfig): boolean {
  if (value.rounds.length > 1) return true;
  const [round] = value.rounds;
  return (
    round?.type !== SINGLE_ROUND.type ||
    round?.durationMinutes !== SINGLE_ROUND.durationMinutes ||
    round?.focus !== SINGLE_ROUND.focus ||
    Boolean(round?.answerFormat) ||
    Boolean(round?.personaLibraryId)
  );
}

/** Build the interview: one round, or several. */
export function LoopStep({
  value,
  practiceMode,
  jobDescriptionText,
  personaLibrary,
  onChange,
}: {
  value: InterviewLoopConfig;
  practiceMode: PracticeMode;
  jobDescriptionText: string;
  personaLibrary: PersonaLibraryEntry[];
  onChange: (value: InterviewLoopConfig) => void;
}) {
  const rounds = value.rounds;
  const isLoop = rounds.length > 1;
  const canSuggest = jobDescriptionText.trim().length >= MIN_SUGGESTION_CHARS;

  const [pendingPreset, setPendingPreset] =
    useState<InterviewLoopConfig | null>(null);

  const applyPreset = (next: InterviewLoopConfig) => {
    if (isCustomised(value)) {
      setPendingPreset(next);
      return;
    }
    onChange(next);
  };

  const updateRound = (index: number, patch: Partial<InterviewRoundConfig>) => {
    onChange({
      ...value,
      rounds: rounds.map((round, i) =>
        i === index ? { ...round, ...patch } : round,
      ),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className={PANEL_LABEL}>Start from</span>
        {PRESETS.map((preset) => (
          <Button
            key={preset.id}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyPreset(preset.build(practiceMode))}
          >
            {preset.label}
          </Button>
        ))}
        {canSuggest && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              applyPreset(
                suggestLoopFromJobDescription(jobDescriptionText, practiceMode),
              )
            }
          >
            Suggest from job description
          </Button>
        )}
      </div>

      <ConfirmDeleteDialog
        open={pendingPreset !== null}
        onOpenChange={(open) => {
          if (!open) setPendingPreset(null);
        }}
        title="Replace your rounds?"
        description="Starting from a preset discards the rounds you have set up, including any per-round interviewer and break settings."
        confirmLabel="Use preset"
        onConfirm={() => {
          if (pendingPreset) onChange(pendingPreset);
          setPendingPreset(null);
        }}
      />

      {isLoop && (
        <div className="flex flex-wrap items-center gap-1.5 border-y border-border py-3">
          {rounds.map((round, index) => (
            <div key={round.id} className="flex items-center gap-1.5">
              {index > 0 && (
                <ChevronRight
                  className="h-3.5 w-3.5 text-muted-foreground/70"
                  aria-hidden
                />
              )}
              <RoundTag
                type={round.type}
                durationMinutes={round.durationMinutes}
              />
            </div>
          ))}
        </div>
      )}

      <div className="space-y-6">
        {rounds.map((round, index) => (
          <RoundCard
            key={round.id}
            round={round}
            index={index}
            total={rounds.length}
            personaLibrary={personaLibrary}
            onChange={(patch) => updateRound(index, patch)}
            onRemove={
              isLoop ? () => onChange(removeRoundFromLoop(value, index)) : null
            }
          />
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange(appendRoundToLoop(value, practiceMode))}
      >
        <Plus />
        Add round
      </Button>
    </div>
  );
}
