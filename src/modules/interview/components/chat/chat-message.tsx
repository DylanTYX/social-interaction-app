import { Loader2, Mic, Volume2 } from "lucide-react";
import { memo } from "react";

import type { MicroFeedbackTone } from "@/modules/assessment/domain/micro-feedback";
import { splitProblemStatement } from "@/modules/interview/domain/problem-statement";
import type { TranscriptMessage } from "@/modules/interview/domain/transcript";
import { Button } from "@/shared/components/ui/button";
import { initialsFromName } from "@/shared/lib/format";
import { TILE_ACCENT, tileColorForKey } from "@/shared/lib/tile-colors";
import { cn } from "@/shared/lib/utils";

import { MessageMarkdown } from "./message-markdown";
import { ProblemCard } from "./problem-card";

interface ChatMessageProps {
  message: TranscriptMessage;
  personaName: string;
  /** Withhold the words of a message that was spoken. */
  spokenOnly?: boolean;
  onHideTranscript?: () => void;
  onShowTranscript?: () => void;
}

const FEEDBACK_TONE_CLASS: Record<MicroFeedbackTone, string> = {
  positive: "border-success-border bg-success-subtle text-success-emphasis",
  constructive: "border-warning-border bg-warning-subtle text-warning-emphasis",
  neutral: "border-border bg-muted/50 text-foreground/80",
};

/** One transcript bubble. */
export const ChatMessage = memo(function ChatMessage({
  message,
  personaName,
  spokenOnly = false,
  onHideTranscript,
  onShowTranscript,
}: ChatMessageProps) {
  const { role, content, timestamp, delivery } = message;
  const { feedbackHint, feedbackTone = "neutral", feedbackLoading } = message;
  const isUser = role === "user";
  // A coding problem stays on screen even when the spoken words are withheld.
  const { spoken, problem } = isUser
    ? { spoken: content, problem: null }
    : splitProblemStatement(content);

  const displayName = isUser ? "You" : personaName;
  const initials = isUser ? "You" : initialsFromName(personaName);

  return (
    <div
      className={cn(
        "flex gap-3 items-start",
        isUser && "flex-row-reverse",
        isUser && "animate-in fade-in-0 slide-in-from-bottom-2 duration-200",
      )}
    >
      <div
        className={cn(
          "h-8 w-8 rounded-full flex items-center justify-center shrink-0 font-display text-xs font-semibold text-white",
          isUser ? "bg-primary" : TILE_ACCENT[tileColorForKey(personaName)],
        )}
      >
        {initials}
      </div>

      <div className={cn("flex flex-col max-w-[75%]", isUser && "items-end")}>
        <div className="flex items-baseline gap-2 mb-1">
          <span
            className={cn(
              "text-xs font-medium",
              isUser ? "text-primary-emphasis" : "text-foreground/80",
            )}
          >
            {displayName}
          </span>
          <span className="text-[10px] text-muted-foreground">{timestamp}</span>
        </div>

        <div
          className={cn(
            "rounded-xl px-4 py-2.5",
            isUser
              ? "rounded-tr-sm bg-primary text-white"
              : "rounded-tl-sm border border-border bg-card text-foreground",
          )}
        >
          {spokenOnly ? (
            <div className="space-y-3">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <Volume2
                  className="h-4 w-4 shrink-0 text-muted-foreground/70"
                  aria-hidden
                />
                <span>Asked out loud.</span>
                {onShowTranscript && (
                  <Button
                    type="button"
                    variant="link"
                    size="inline"
                    onClick={onShowTranscript}
                  >
                    Show transcript
                  </Button>
                )}
              </p>
              {problem !== null && <ProblemCard problem={problem} />}
            </div>
          ) : isUser ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {content}
            </p>
          ) : (
            <div className="space-y-4 text-sm leading-relaxed [&_hr]:my-5 [&_hr]:border-border [&_h1]:mt-2 [&_h2]:mt-2 [&_h3]:mt-1.5 [&_h4]:mt-1.5 [&_h5]:mt-1 [&_h6]:mt-1">
              <MessageMarkdown>{spoken || " "}</MessageMarkdown>
              {problem !== null && <ProblemCard problem={problem} />}
              {onHideTranscript && (
                <Button
                  type="button"
                  variant="link"
                  size="inline"
                  onClick={onHideTranscript}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Hide transcript
                </Button>
              )}
            </div>
          )}
        </div>

        {isUser && (feedbackLoading || feedbackHint) && (
          <p
            // Keyed so the settled hint animates in as a new element.
            key={feedbackLoading ? "pending" : "settled"}
            className={cn(
              "mt-1.5 max-w-full rounded-lg border px-3 py-1.5 text-xs leading-relaxed",
              feedbackLoading
                ? "border-border bg-muted/50 text-muted-foreground"
                : cn(
                    "animate-in fade-in-0 slide-in-from-top-1 duration-200",
                    FEEDBACK_TONE_CLASS[feedbackTone],
                  ),
            )}
          >
            {feedbackLoading ? (
              <>
                <Loader2
                  className="mr-1.5 inline h-3 w-3 animate-spin text-primary"
                  aria-hidden
                />
                Coach is reviewing your answer…
              </>
            ) : (
              feedbackHint
            )}
          </p>
        )}

        {isUser && delivery && (
          <p className="mt-1.5 flex animate-in items-center gap-1.5 rounded-lg border border-primary-border bg-primary-subtle px-3 py-1.5 text-xs font-medium text-primary-emphasis fade-in-0 slide-in-from-top-1 duration-200">
            <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {delivery}
          </p>
        )}
      </div>
    </div>
  );
});
