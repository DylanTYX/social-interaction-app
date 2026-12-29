"use client";

import { AlertCircle, Loader2, Mic, RotateCw, Square } from "lucide-react";

import { SilenceIndicator } from "@/modules/speech/components/silence-indicator";
import { SILENCE_SUBMIT_MS } from "@/modules/speech/domain/silence-detection";
import { describeSpeechError } from "@/modules/speech/domain/speech-errors";
import { countWords } from "@/modules/speech/domain/speech-metrics";
import {
  type SpeechAnswerCompletion,
  useSpeechAnswer,
} from "@/modules/speech/hooks/use-speech-answer";
import { AnswerCountdown } from "@/shared/components/answer-countdown";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

type RecorderState = "connecting" | "idle" | "recording" | "processing";

/** The spoken answer surface for a drill. */
export function DrillSpeakInput({
  timeLimitSeconds,
  phraseList,
  disabled,
  lastAnswer,
  onComplete,
}: {
  timeLimitSeconds: number;
  /** Recognition bias, usually the drill question itself. */
  phraseList?: string[];
  /** True while the coach is reading the answer. */
  disabled?: boolean;
  /** The answer most recently sent, shown until the next recording starts. */
  lastAnswer?: string;
  onComplete: (completion: SpeechAnswerCompletion) => void;
}) {
  const speech = useSpeechAnswer({
    timeLimitSeconds,
    phraseList,
    onComplete,
  });

  if (speech.tokenError) {
    return (
      <Alert variant="warning" className="flex flex-wrap items-start gap-3">
        <AlertCircle className="shrink-0" aria-hidden />
        <AlertDescription className="block min-w-48 flex-1">
          The microphone could not be set up.{" "}
          {describeSpeechError(speech.tokenError)} You can still type your
          answer.
        </AlertDescription>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 border-warning-border bg-card"
          onClick={speech.retryToken}
        >
          <RotateCw />
          Try again
        </Button>
      </Alert>
    );
  }

  const state: RecorderState = speech.isRecording
    ? "recording"
    : disabled
      ? "processing"
      : speech.tokenStatus === "ready"
        ? "idle"
        : "connecting";

  const silenceSeconds = Math.round(SILENCE_SUBMIT_MS / 1000);
  const minutes = Math.round(timeLimitSeconds / 60);

  const copy: Record<RecorderState, { title: string; hint: string }> = {
    connecting: {
      title: "Connecting to your microphone…",
      hint: "This takes a moment.",
    },
    idle: {
      title: "Tap to answer out loud",
      hint: `Up to ${minutes} minutes. Stop talking for ${silenceSeconds} seconds and your answer is sent.`,
    },
    recording: {
      title: "Listening",
      hint: `Pause for ${silenceSeconds} seconds when you're done, or tap to finish now.`,
    },
    processing: {
      title: "Coaching your answer…",
      hint: "Your feedback appears below.",
    },
  };

  const settled = speech.finalTranscript.trim();
  const pending = speech.interimTranscript.trim();
  const hearing = Boolean(settled || pending);
  const showLast =
    !speech.isRecording && !hearing && Boolean(lastAnswer?.trim());
  const words = hearing
    ? countWords(`${settled} ${pending}`)
    : showLast
      ? countWords(lastAnswer ?? "")
      : 0;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-150",
        state === "recording"
          ? "border-primary ring-[3px] ring-primary-muted"
          : "border-border",
      )}
    >
      <div className="flex items-center gap-4 px-4 py-4 sm:px-5">
        <Button
          size="icon"
          onClick={
            state === "recording"
              ? () => void speech.stop()
              : () => void speech.start()
          }
          disabled={state === "processing" || state === "connecting"}
          aria-label={
            state === "recording" ? "Submit answer now" : "Start answering"
          }
          className="size-14 shrink-0 rounded-full"
        >
          {state === "processing" || state === "connecting" ? (
            <Loader2 className="size-6 animate-spin" aria-hidden />
          ) : state === "recording" ? (
            <Square className="size-5 fill-current" aria-hidden />
          ) : (
            <Mic className="size-6" aria-hidden />
          )}
        </Button>

        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="font-medium text-foreground">{copy[state].title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {copy[state].hint}
          </p>
        </div>

        <div className="hidden shrink-0 text-right sm:block">
          <AnswerCountdown
            // Remounted when recording stops, to show the full limit again.
            key={speech.isRecording ? "recording" : "idle"}
            deadlineMs={speech.answerDeadlineMs ?? undefined}
            timeLimitSeconds={timeLimitSeconds}
            paused={!speech.isRecording}
            label={null}
            className="font-display text-xl leading-none font-semibold tabular-nums"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {speech.isRecording ? "left" : "time limit"}
          </p>
        </div>
      </div>

      <div className="border-t border-border bg-muted/30 px-4 py-4 sm:px-5">
        <div className="flex h-5 items-center justify-between gap-3">
          <p className={PANEL_LABEL}>
            {speech.isRecording || hearing
              ? "Hearing"
              : showLast
                ? "Your answer"
                : "Transcript"}
          </p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
            <SilenceIndicator deadline={speech.silenceDeadline} />
            {/* The clock, for screens too narrow to hold it in the row above. */}
            {speech.isRecording && (
              <AnswerCountdown
                key="narrow"
                deadlineMs={speech.answerDeadlineMs ?? undefined}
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
          className="mt-2 max-h-72 min-h-20 overflow-y-auto text-[15px] leading-relaxed"
        >
          {speech.recordingError ? (
            <Alert variant="warning" className="px-3 py-2">
              <AlertDescription>
                {describeSpeechError(speech.recordingError)}
              </AlertDescription>
            </Alert>
          ) : hearing ? (
            <p>
              <span className="text-foreground">{settled}</span>
              {settled && pending ? " " : null}
              <span className="text-muted-foreground/70">{pending}</span>
            </p>
          ) : speech.isRecording ? (
            <p className="text-muted-foreground/70">
              Start whenever you&apos;re ready.
            </p>
          ) : showLast ? (
            <p className="whitespace-pre-line text-foreground/80">
              {lastAnswer}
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
