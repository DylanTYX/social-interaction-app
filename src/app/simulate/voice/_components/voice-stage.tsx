"use client";

import { Check, Code2, Mic, Pause, RotateCcw } from "lucide-react";

import { AnswerTipCard } from "@/modules/interview/components/chat/answer-tip-card";
import { TurnErrorCard } from "@/modules/interview/components/chat/turn-error-card";
import { VOICE_ANSWER_TIME_LIMIT_SECONDS } from "@/modules/interview/domain/answer-time-limits";
import { SilenceIndicator } from "@/modules/speech/components/silence-indicator";
import { describeSpeechError } from "@/modules/speech/domain/speech-errors";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

import { AnswerClock } from "./answer-clock";
import { UnheardAlert } from "./unheard-alert";
import { Waveform } from "./waveform";
import type { VoiceInterview } from "../_hooks/use-voice-interview";

type Stage =
  "joining" | "thinking" | "speaking" | "listening" | "paused" | "waiting";

function readStage({
  messages,
  isSending,
  speech,
  voice,
}: VoiceInterview): Stage {
  if (speech.isRecording) return "listening";
  if (voice.isSpeaking) return "speaking";
  if (isSending) return "thinking";
  if (messages.length === 0) return "joining";
  return speech.isPaused ? "paused" : "waiting";
}

const STATUS: Record<Stage, (name: string) => string> = {
  joining: (name) => `${name} is joining…`,
  thinking: (name) => `${name} is thinking…`,
  speaking: (name) => `${name} is speaking`,
  listening: (name) => `${name} is listening`,
  paused: () => "Paused",
  waiting: () => "Your turn",
};

const QUIET_BUTTON =
  "h-12 rounded-full px-4 text-white hover:bg-white/10 hover:text-white sm:px-6";
const MAIN_BUTTON =
  "h-14 min-w-34 rounded-full bg-white px-7 text-base text-navy hover:bg-white/90";

/** One question at a time: who is speaking, what was asked, and the answer. */
export function VoiceStage({
  interview,
  personaName,
  questionShown,
  onQuestionShownChange,
  canWriteCode,
}: {
  interview: VoiceInterview;
  personaName: string;
  questionShown: boolean;
  /** Left out when the question cannot be hidden. */
  onQuestionShownChange?: (shown: boolean) => void;
  canWriteCode: boolean;
}) {
  const { messages, speech, voice, question, latestTip } = interview;
  const stage = readStage(interview);
  const firstName = personaName.split(" ")[0];
  const words = `${speech.finalTranscript} ${speech.interimTranscript}`.trim();
  const speechError = describeSpeechError(speech.recordingError);

  return (
    <main className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 pb-6">
      <div className="flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 py-6 text-center">
        <InitialsAvatar
          name={personaName}
          className={cn(
            "size-24 text-3xl ring-8 ring-white/5 transition-shadow duration-500 sm:size-32 sm:text-4xl",
            (stage === "listening" || stage === "speaking") &&
              "shadow-[0_0_0_20px_rgb(255_255_255/0.04)] ring-white/10",
          )}
        />
        <p role="status" className="text-base text-white/70">
          {STATUS[stage](firstName)}
        </p>

        {question.spoken && questionShown && (
          <h1 className="font-display text-2xl leading-snug font-semibold tracking-tight text-pretty whitespace-pre-line sm:text-4xl sm:leading-[1.2]">
            {question.spoken}
          </h1>
        )}
        {question.problem !== null && (
          <pre className="max-h-64 w-full overflow-y-auto rounded-xl bg-white/5 p-4 text-left font-sans text-sm leading-relaxed whitespace-pre-wrap text-white/90">
            {question.problem}
          </pre>
        )}
        {question.spoken && onQuestionShownChange && (
          <Button
            type="button"
            variant="link"
            size="inline"
            onClick={() => onQuestionShownChange(!questionShown)}
            className="text-sm text-white/60 hover:text-white"
          >
            {questionShown ? "Hide the words" : "Show the words"}
          </Button>
        )}

        {canWriteCode && messages.length > 0 && (
          <Button
            type="button"
            variant="inverse"
            onClick={() => void interview.setWritingCode(true)}
            disabled={interview.isSending}
            className="rounded-full"
          >
            <Code2 />
            Open the code editor
          </Button>
        )}

        {interview.error && (
          <TurnErrorCard
            message={interview.error}
            unsentAnswer={interview.unsentAnswer?.userMessage}
            isSending={interview.isSending}
            onSendAgain={interview.resendAnswer}
          />
        )}
        {voice.unheardMessage && (
          <UnheardAlert
            issue={voice.audioIssue}
            disabled={voice.isSpeaking}
            onPlay={() => void interview.replayUnheard()}
          />
        )}
        {latestTip && stage !== "listening" && (
          <AnswerTipCard tip={latestTip} className="w-full" />
        )}
        {words && (
          <p
            aria-live="polite"
            className="max-h-32 w-full overflow-y-auto text-base leading-relaxed text-white/70"
          >
            &ldquo;{words}&rdquo;
          </p>
        )}
        {speechError && (
          <p role="alert" className="text-sm text-warning-border">
            {speechError}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-center gap-5">
        <Waveform active={stage === "listening"} />
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-full border border-white/10 glass-dark p-2 sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => void interview.repeatQuestion()}
            disabled={
              !question.spoken ||
              !(["listening", "paused", "waiting"] as Stage[]).includes(stage)
            }
            className={QUIET_BUTTON}
          >
            <RotateCcw />
            Repeat
          </Button>
          {stage === "listening" ? (
            <Button
              type="button"
              onClick={() => void speech.stop()}
              disabled={!words}
              className={MAIN_BUTTON}
            >
              <Check />
              I&apos;m done
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => void interview.startAnswering()}
              disabled={stage === "joining" || stage === "thinking"}
              className={MAIN_BUTTON}
            >
              <Mic />
              {stage === "paused" ? "Carry on" : "Answer"}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={() => void speech.pause()}
            disabled={stage !== "listening"}
            className={QUIET_BUTTON}
          >
            <Pause />
            Pause
          </Button>
        </div>
        <div className="flex h-5 items-center text-sm text-white/60">
          {speech.silenceDeadline ? (
            <SilenceIndicator
              deadline={speech.silenceDeadline}
              className="text-white"
            />
          ) : stage === "listening" && speech.answerDeadlineMs ? (
            <AnswerClock
              deadlineMs={speech.answerDeadlineMs}
              limitSeconds={VOICE_ANSWER_TIME_LIMIT_SECONDS}
            />
          ) : interview.isRetryingOpening ? (
            "Getting the first question…"
          ) : stage === "speaking" ? (
            "Your microphone opens when the question ends."
          ) : stage === "paused" ? (
            "Your answer so far is kept."
          ) : null}
        </div>
      </div>
    </main>
  );
}
