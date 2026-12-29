"use client";

import { Loader2, Mic, Square, VolumeX } from "lucide-react";

import { SilenceIndicator } from "@/modules/speech/components/silence-indicator";
import { SILENCE_SUBMIT_MS } from "@/modules/speech/domain/silence-detection";
import { describeSpeechError } from "@/modules/speech/domain/speech-errors";
import { countWords } from "@/modules/speech/domain/speech-metrics";
import type { SilenceDeadline } from "@/modules/speech/hooks/use-speech-answer";
import { AnswerCountdown } from "@/shared/components/answer-countdown";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Alert } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

interface VoiceInputProps {
  isRecording: boolean;
  isProcessing: boolean;
  isSpeakingTts: boolean;
  interimTranscript: string;
  finalTranscript: string;
  recordingError: string | null;
  timeLimitSeconds: number;
  /** When the answer will be cut off. */
  deadlineMs: number | null;
  silenceDeadline: SilenceDeadline | null;
  onStart: () => void;
  onStop: () => void;
  onStopTts: () => void;
}

type VoiceState = "idle" | "recording" | "speaking" | "processing";

/** The spoken answer surface for an interview. */
export function VoiceInput({
  isRecording,
  isProcessing,
  isSpeakingTts,
  interimTranscript,
  finalTranscript,
  recordingError,
  timeLimitSeconds,
  deadlineMs,
  silenceDeadline,
  onStart,
  onStop,
  onStopTts,
}: VoiceInputProps) {
  const state: VoiceState = isRecording
    ? "recording"
    : isSpeakingTts
      ? "speaking"
      : isProcessing
        ? "processing"
        : "idle";

  const settled = finalTranscript.trim();
  const pending = interimTranscript.trim();
  const hearing = Boolean(settled || pending);
  const words = hearing ? countWords(`${settled} ${pending}`) : 0;
  const silenceSeconds = Math.round(SILENCE_SUBMIT_MS / 1000);
  const errorMessage = describeSpeechError(recordingError);

  const copy: Record<VoiceState, { title: string; hint: string }> = {
    idle: {
      title: "Your turn next",
      hint: "Your microphone opens when the interviewer finishes.",
    },
    recording: {
      title: "Listening",
      hint: `Pause for ${silenceSeconds} seconds when you're done, or tap to finish now.`,
    },
    speaking: {
      title: "Interviewer speaking",
      hint: "Tap the microphone to cut in and answer now.",
    },
    processing: {
      title: "Sending your answer…",
      hint: "The interviewer replies in a moment.",
    },
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-150",
        state === "recording"
          ? "border-primary ring-[3px] ring-primary-muted"
          : "border-border",
      )}
    >
      <div className="flex items-center gap-4 px-4 py-3.5 sm:px-5">
        <Button
          size="icon"
          onClick={state === "recording" ? onStop : onStart}
          disabled={state === "processing"}
          aria-label={
            state === "recording"
              ? "Submit answer now"
              : state === "speaking"
                ? "Interrupt and answer now"
                : "Start answering"
          }
          className="size-12 shrink-0 rounded-full"
        >
          {state === "processing" ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : state === "recording" ? (
            <Square className="size-4 fill-current" aria-hidden />
          ) : (
            <Mic className="size-5" aria-hidden />
          )}
        </Button>

        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="font-medium text-foreground">{copy[state].title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {copy[state].hint}
          </p>
        </div>

        {state === "speaking" ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onStopTts}
            className="shrink-0"
          >
            <VolumeX />
            Stop voice
          </Button>
        ) : (
          <div className="hidden shrink-0 text-right sm:block">
            <AnswerCountdown
              // Remounted so that stopping resets the clock to the full limit.
              key={isRecording ? "recording" : "idle"}
              deadlineMs={deadlineMs ?? undefined}
              timeLimitSeconds={timeLimitSeconds}
              paused={!isRecording}
              label={null}
              className="font-display text-xl leading-none font-semibold tabular-nums"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {isRecording ? "left" : "per answer"}
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-border bg-muted/30 px-4 py-3 sm:px-5">
        <div className="flex h-5 items-center justify-between gap-3">
          <p className={PANEL_LABEL}>
            {isRecording || hearing ? "Hearing" : "Transcript"}
          </p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
            <SilenceIndicator deadline={silenceDeadline} />
            {/* The clock, for screens too narrow to hold it in the row above. */}
            {isRecording && (
              <AnswerCountdown
                key="narrow"
                deadlineMs={deadlineMs ?? undefined}
                timeLimitSeconds={timeLimitSeconds}
                label={null}
                className="sm:hidden"
              />
            )}
            {words > 0 && (
              <span>
                {words} word{words === 1 ? "" : "s"}
              </span>
            )}
          </div>
        </div>

        <div
          aria-live="polite"
          className="mt-2 max-h-32 min-h-12 overflow-y-auto text-[15px] leading-relaxed"
        >
          {errorMessage ? (
            <Alert variant="warning" className="block px-3 py-2">
              {errorMessage}
            </Alert>
          ) : hearing ? (
            <p>
              <span className="text-foreground">{settled}</span>
              {settled && pending ? " " : null}
              <span className="text-muted-foreground/70">{pending}</span>
            </p>
          ) : isRecording ? (
            <p className="text-muted-foreground/70">
              Start whenever you&apos;re ready.
            </p>
          ) : (
            <p className="text-muted-foreground/70">
              Your words appear here as you speak.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
