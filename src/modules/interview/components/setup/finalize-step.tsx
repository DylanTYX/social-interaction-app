import { CheckCircle2, Loader2, MessageSquare, Mic } from "lucide-react";
import type { ReactNode } from "react";

import {
  describeResolvedVoice,
  resolveVoiceForPersona,
} from "@/modules/personas/domain/persona-voice";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Label } from "@/shared/components/ui/label";
import { Switch } from "@/shared/components/ui/switch";
import { cn } from "@/shared/lib/utils";

import type { MicrophoneStatus } from "./setup-summary";

/** What is left to check before starting: the microphone and preferences. */
export function FinalizeStep({
  setup,
  onUpdate,
  onModeChange,
  microphoneStatus,
  microphoneMessage,
}: {
  setup: InterviewSetupState;
  onUpdate: (partial: Partial<InterviewSetupState>) => void;
  onModeChange: (mode: PracticeMode) => void;
  microphoneStatus: MicrophoneStatus;
  microphoneMessage: string | null;
}) {
  const voice = setup.practiceMode === "voice";

  return (
    <div className="space-y-6">
      {voice ? (
        <Card className="gap-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Voice</CardTitle>
            <CardDescription>
              The interviewer speaks, and you answer out loud.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            <MicrophoneRow
              status={microphoneStatus}
              failure={microphoneMessage}
              onSwitchToText={() => onModeChange("text")}
            />
            <ToggleRow
              id="tts-enabled"
              label="Hear the interviewer"
              hint="The interviewer's questions are read aloud. Turn off to read them instead."
              checked={setup.voiceConfig.ttsEnabled}
              onCheckedChange={(checked) =>
                onUpdate({
                  voiceConfig: { ...setup.voiceConfig, ttsEnabled: checked },
                })
              }
            />

            <ToggleRow
              id="accents-enabled"
              label="Interviewer accents"
              hint={
                <>
                  Each interviewer speaks English with the accent their
                  nationality suggests. Turn off for neutral English throughout.{" "}
                  {describeResolvedVoice(
                    resolveVoiceForPersona({
                      nationality: setup.personaConfig.nationality,
                      voiceGender: setup.personaConfig.voiceGender,
                      accentsEnabled: setup.voiceConfig.accentsEnabled,
                    }),
                    setup.personaConfig.name,
                    setup.personaConfig.nationality,
                  )}
                  {setup.interviewLoop.enabled &&
                    setup.interviewLoop.rounds.some(
                      (round) => round.personaLibraryId,
                    ) &&
                    " Rounds with their own interviewer use that interviewer's accent."}
                </>
              }
              checked={setup.voiceConfig.accentsEnabled}
              onCheckedChange={(checked) =>
                onUpdate({
                  voiceConfig: {
                    ...setup.voiceConfig,
                    accentsEnabled: checked,
                  },
                })
              }
            />
          </CardContent>
        </Card>
      ) : (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground">
          <span>Interviews are spoken.</span>
          <Button
            type="button"
            variant="link"
            size="inline"
            className="gap-1.5"
            onClick={() => onModeChange("voice")}
          >
            <Mic className="size-3.5" aria-hidden />
            Switch to a voice interview
          </Button>
        </p>
      )}

      <Card className="gap-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">During the interview</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          <ToggleRow
            id="stream-responses"
            label="Stream replies as they are written"
            hint={
              voice
                ? "The interviewer starts speaking before the whole reply is ready, which cuts the pause."
                : "Show the interviewer's reply as it is written rather than all at once."
            }
            checked={setup.streamResponses}
            onCheckedChange={(checked) =>
              onUpdate({ streamResponses: checked })
            }
          />
          <ToggleRow
            id="live-coaching"
            label="Live coaching tips"
            hint="Short notes after each answer, including what you did well."
            checked={setup.liveCoachingEnabled}
            onCheckedChange={(checked) =>
              onUpdate({ liveCoachingEnabled: checked })
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}

const MICROPHONE_COPY: Record<
  MicrophoneStatus,
  { title: string; hint: string }
> = {
  idle: {
    title: "Microphone",
    hint: "Checked when you press Start interview. Your browser asks for permission the first time, and nothing is recorded until the interview begins.",
  },
  checking: {
    title: "Checking your microphone…",
    hint: "Allow access if your browser asks.",
  },
  ready: {
    title: "Microphone working",
    hint: "You're ready to answer out loud.",
  },
  failed: {
    title: "The microphone is not working yet",
    hint: "Microphone access was denied or unavailable.",
  },
};

function MicrophoneIcon({ status }: { status: MicrophoneStatus }) {
  const className = "mt-0.5 h-5 w-5 shrink-0";
  if (status === "ready") {
    return (
      <CheckCircle2 className={cn(className, "text-success")} aria-hidden />
    );
  }
  if (status === "checking") {
    return (
      <Loader2
        className={cn(className, "animate-spin text-primary")}
        aria-hidden
      />
    );
  }
  return (
    <Mic
      className={cn(
        className,
        status === "failed"
          ? "text-warning-emphasis"
          : "text-muted-foreground/70",
      )}
      aria-hidden
    />
  );
}

function MicrophoneRow({
  status,
  failure,
  onSwitchToText,
}: {
  status: MicrophoneStatus;
  /** Why the check failed, when the browser said. */
  failure: string | null;
  onSwitchToText: () => void;
}) {
  const { title, hint } = MICROPHONE_COPY[status];
  const failed = status === "failed";

  return (
    <div className="flex items-start gap-4 py-4">
      <MicrophoneIcon status={status} />
      <div className="min-w-0 flex-1" aria-live="polite">
        <p className="font-medium text-foreground">{title}</p>
        <p
          className={cn(
            "mt-0.5 text-sm",
            failed ? "text-warning-emphasis" : "text-muted-foreground",
          )}
          role={failed ? "alert" : undefined}
        >
          {failed ? (failure ?? hint) : hint}
        </p>
        {failed && (
          <Button
            type="button"
            variant="link"
            size="inline"
            className="mt-2 gap-1.5"
            onClick={onSwitchToText}
          >
            <MessageSquare className="size-3.5" aria-hidden />
            Switch to a text interview
          </Button>
        )}
      </div>
    </div>
  );
}

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  hint: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-4">
      <div className="space-y-1">
        <Label htmlFor={id}>{label}</Label>
        <p className="text-xs leading-5 text-muted-foreground">{hint}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="mt-0.5"
      />
    </div>
  );
}
