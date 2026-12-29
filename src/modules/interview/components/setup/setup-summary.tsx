import { ChevronRight, MessageSquare, Mic } from "lucide-react";

import { describeDifficulty } from "@/modules/assessment/domain/interview-difficulty";
import { targetTurnsForRound } from "@/modules/interview/domain/interview-progress";
import { briefTitle } from "@/modules/interview/domain/scenarios";
import { RoundTag } from "@/modules/rounds/components/round-tag";
import { getCurrentRound } from "@/modules/rounds/domain/interview-rounds";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";

import {
  BlockedReason,
  SetupActions,
  type SetupActionsProps,
} from "./setup-actions";

export type MicrophoneStatus = "idle" | "checking" | "ready" | "failed";

/** The interview you are building, beside every step, with the step buttons. */
export function SetupSummary({
  setup,
  microphoneStatus,
  stepLabel,
  actions,
}: {
  /** The setup as launch will record it, documents resolved to library rows. */
  setup: InterviewSetupState;
  microphoneStatus: MicrophoneStatus;
  stepLabel: string;
  actions: SetupActionsProps;
}) {
  const { isVoice, isLastStep } = actions;
  const ModeIcon = isVoice ? Mic : MessageSquare;
  const loop = setup.interviewLoop;
  const rounds = loop.enabled ? loop.rounds : [getCurrentRound(loop)];
  const questions = rounds.reduce(
    (sum, round) => sum + targetTurnsForRound(round),
    0,
  );
  const minutes = rounds.reduce((sum, round) => sum + round.durationMinutes, 0);
  const brief = setup.customScenarioBrief?.trim() ?? "";
  const difficulty = describeDifficulty(
    setup.personaConfig.strictness,
    setup.personaConfig.warmth,
  );

  return (
    <Card className="gap-0 py-0" aria-label="Your interview">
      <div className="border-b border-border px-5 py-4">
        <p className={PANEL_LABEL}>Your interview</p>
        <p className="mt-2 flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-foreground">
          <ModeIcon className="h-4 w-4 text-primary" aria-hidden />
          {isVoice ? "Voice interview" : "Text interview"}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
          {questions} questions · about {minutes} min
        </p>
      </div>

      <dl className="divide-y divide-border px-5">
        <Row label="Brief">
          {brief ? (
            <span className="text-foreground">{briefTitle(brief)}</span>
          ) : (
            <span className="text-muted-foreground/70">Not written yet</span>
          )}
        </Row>

        <Row label={rounds.length > 1 ? `${rounds.length} rounds` : "Round"}>
          <span className="flex flex-wrap items-center gap-1">
            {rounds.map((round, index) => (
              <span key={round.id} className="flex items-center gap-1">
                {index > 0 && (
                  <ChevronRight
                    className="h-3 w-3 text-muted-foreground/70"
                    aria-hidden
                  />
                )}
                <RoundTag
                  type={round.type}
                  durationMinutes={round.durationMinutes}
                />
              </span>
            ))}
          </span>
          {rounds.length > 1 && (
            <span className="mt-1.5 block text-xs text-muted-foreground tabular-nums">
              {loop.breakMinutes} min break between rounds
            </span>
          )}
        </Row>

        <Row label="Interviewer">
          <span className="flex items-center gap-2.5">
            <InitialsAvatar name={setup.personaConfig.name} size="sm" />
            <span className="min-w-0">
              <span className="block truncate font-medium text-foreground">
                {setup.personaConfig.name}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {difficulty.label}
              </span>
            </span>
          </span>
        </Row>

        <Row label="Job description">
          <DocumentValue
            enabled={setup.jobDescription.enabled}
            title={setup.jobDescription.savedTitle}
          />
        </Row>

        <Row label="Resume">
          <DocumentValue
            enabled={setup.resume.enabled}
            title={setup.resume.savedTitle}
          />
        </Row>

        {isVoice && (
          <Row label="Microphone">
            <MicrophoneValue status={microphoneStatus} />
          </Row>
        )}
      </dl>

      <div className="space-y-2 border-t border-border px-5 py-4">
        {isLastStep && (
          <p className="text-xs leading-5 text-muted-foreground">
            Each answer is scored and shapes the next question. You get a full
            report at the end.
          </p>
        )}
        <BlockedReason>{actions.blockedReason}</BlockedReason>
        {isLastStep && isVoice && microphoneStatus === "failed" && (
          <BlockedReason>
            Your microphone isn&apos;t working. Fix it and press Start interview
            again, or switch to a text interview.
          </BlockedReason>
        )}
        <div className="hidden space-y-2 lg:block">
          <SetupActions {...actions} layout="stack" />
        </div>
        <p className="sr-only" aria-live="polite">
          Step: {stepLabel}
        </p>
      </div>
    </Card>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="py-3">
      <dt className={PANEL_LABEL}>{label}</dt>
      <dd className="mt-1.5 text-sm">{children}</dd>
    </div>
  );
}

function DocumentValue({
  enabled,
  title,
}: {
  enabled: boolean;
  title: string | null;
}) {
  if (!enabled)
    return <span className="text-muted-foreground/70">Not used</span>;
  if (!title) return <span className="text-warning-emphasis">None chosen</span>;
  return <span className="block truncate text-foreground">{title}</span>;
}

const MICROPHONE_VALUE: Record<
  MicrophoneStatus,
  { label: string; dot: string; text: string }
> = {
  idle: {
    label: "Checked when you start",
    dot: "bg-muted-foreground/40",
    text: "text-muted-foreground",
  },
  checking: {
    label: "Checking…",
    dot: "bg-muted-foreground/40",
    text: "text-muted-foreground",
  },
  ready: { label: "Working", dot: "bg-success", text: "text-foreground" },
  failed: {
    label: "Not working yet",
    dot: "bg-warning",
    text: "text-warning-emphasis",
  },
};

function MicrophoneValue({ status }: { status: MicrophoneStatus }) {
  const { label, dot, text } = MICROPHONE_VALUE[status];
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-[2px]", dot)} />
      <span className={text}>{label}</span>
    </span>
  );
}
