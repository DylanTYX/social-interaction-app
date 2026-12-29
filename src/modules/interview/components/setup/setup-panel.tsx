"use client";

import { ArrowRight, ChevronDown, Keyboard, Mic } from "lucide-react";
import { type ReactNode, useId } from "react";

import { PersonaSummary } from "@/modules/personas/components/persona-summary";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import {
  QUESTION_COUNTS,
  questionsForRound,
} from "@/modules/rounds/domain/round-length";
import { setLoopQuestions } from "@/modules/sessions/domain/practice-level";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";
import { Button } from "@/shared/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";
import { SegmentedControl } from "@/shared/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Switch } from "@/shared/components/ui/switch";

const MODES = [
  {
    value: "voice",
    label: (
      <>
        <Mic aria-hidden />
        Speak
      </>
    ),
  },
  {
    value: "text",
    label: (
      <>
        <Keyboard aria-hidden />
        Type
      </>
    ),
  },
] as const;

export interface StartState {
  /** What is missing, or null when the interview can start. */
  blockedReason: string | null;
  /** Shown on the button while something is happening. */
  busyLabel: string | null;
  error: string | null;
  onStart: () => void;
}

interface SetupPanelProps {
  setup: InterviewSetupState;
  start: StartState;
  onUpdate: (partial: Partial<InterviewSetupState>) => void;
  onModeChange: (mode: PracticeMode) => void;
  onChangeInterviewer: () => void;
}

function totalMinutes({ interviewLoop }: InterviewSetupState): number {
  return interviewLoop.rounds.reduce(
    (sum, round) => sum + round.durationMinutes,
    0,
  );
}

function ModeControl({
  setup,
  onModeChange,
}: Pick<SetupPanelProps, "setup" | "onModeChange">) {
  return (
    <SegmentedControl
      aria-label="How you will answer"
      options={MODES}
      value={setup.practiceMode}
      onValueChange={onModeChange}
    />
  );
}

function StartButton({ start }: { start: StartState }) {
  const { blockedReason, busyLabel, error, onStart } = start;
  return (
    <div>
      <Button
        size="lg"
        className="w-full"
        onClick={onStart}
        disabled={blockedReason !== null}
        isPending={busyLabel !== null}
        pendingLabel={busyLabel ?? undefined}
      >
        Start interview
        <ArrowRight />
      </Button>
      {(error ?? blockedReason) && (
        <p
          role={error ? "alert" : "status"}
          className={
            error
              ? "mt-2 text-center text-sm text-destructive"
              : "mt-2 text-center text-sm text-muted-foreground"
          }
        >
          {error ?? blockedReason}
        </p>
      )}
    </div>
  );
}

function PanelRow({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4 text-sm">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-muted-foreground">
          {label}
        </label>
      ) : (
        <span className="text-muted-foreground">{label}</span>
      )}
      <span className="font-medium text-foreground">{children}</span>
    </div>
  );
}

/** What the choices add up to, each of which can be changed here. */
export function SetupPanel({
  setup,
  start,
  onUpdate,
  onModeChange,
  onChangeInterviewer,
}: SetupPanelProps) {
  const id = useId();
  const { interviewLoop, voiceConfig } = setup;
  const isFullDay = interviewLoop.enabled;
  const questions = questionsForRound(interviewLoop.rounds[0]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <PersonaSummary config={setup.personaConfig} />
        <Button
          type="button"
          variant="link"
          size="inline"
          onClick={onChangeInterviewer}
        >
          Change
          <span className="sr-only"> interviewer</span>
        </Button>
      </div>

      <ModeControl setup={setup} onModeChange={onModeChange} />

      <div className="space-y-1.5">
        <PanelRow label="Length" htmlFor={`${id}-length`}>
          <Select
            value={String(questions)}
            onValueChange={(count) =>
              onUpdate({
                interviewLoop: setLoopQuestions(interviewLoop, Number(count)),
              })
            }
          >
            <SelectTrigger id={`${id}-length`} className="bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {[...new Set([...QUESTION_COUNTS, questions])]
                .sort((a, b) => a - b)
                .map((count) => (
                  <SelectItem key={count} value={String(count)}>
                    {count} questions{isFullDay && " a round"}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </PanelRow>
        <PanelRow label="Time">About {totalMinutes(setup)} minutes</PanelRow>
        <Collapsible>
          <CollapsibleTrigger className="group flex min-h-9 w-full items-center justify-between rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
            More options
            <ChevronDown
              className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-1.5 pt-1">
            <PanelRow label="Tip after each answer" htmlFor={`${id}-tips`}>
              <Switch
                id={`${id}-tips`}
                checked={setup.liveCoachingEnabled}
                onCheckedChange={(liveCoachingEnabled) =>
                  onUpdate({ liveCoachingEnabled })
                }
              />
            </PanelRow>
            {setup.practiceMode === "voice" && (
              <>
                <PanelRow label="Hear the interviewer" htmlFor={`${id}-tts`}>
                  <Switch
                    id={`${id}-tts`}
                    checked={voiceConfig.ttsEnabled}
                    onCheckedChange={(ttsEnabled) =>
                      onUpdate({ voiceConfig: { ...voiceConfig, ttsEnabled } })
                    }
                  />
                </PanelRow>
                {voiceConfig.ttsEnabled && (
                  <PanelRow label="Regional accents" htmlFor={`${id}-accents`}>
                    <Switch
                      id={`${id}-accents`}
                      checked={voiceConfig.accentsEnabled}
                      onCheckedChange={(accentsEnabled) =>
                        onUpdate({
                          voiceConfig: { ...voiceConfig, accentsEnabled },
                        })
                      }
                    />
                  </PanelRow>
                )}
              </>
            )}
          </CollapsibleContent>
        </Collapsible>
      </div>

      <StartButton start={start} />
    </div>
  );
}

/** The short version that stays at the bottom of a phone screen. */
export function SetupBar({
  setup,
  start,
  onModeChange,
}: Pick<SetupPanelProps, "setup" | "start" | "onModeChange">) {
  const questions = questionsForRound(setup.interviewLoop.rounds[0]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {setup.interviewLoop.enabled
            ? `${setup.interviewLoop.rounds.length} rounds`
            : `${questions} questions`}
          , about {totalMinutes(setup)} minutes
        </p>
        <ModeControl setup={setup} onModeChange={onModeChange} />
      </div>
      <StartButton start={start} />
    </div>
  );
}
