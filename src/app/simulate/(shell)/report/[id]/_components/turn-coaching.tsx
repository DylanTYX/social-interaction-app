"use client";

import { Lightbulb, Loader2 } from "lucide-react";
import { useState } from "react";

import { CoachingResult } from "@/modules/coaching/components/coaching-result";
import type { SuggestedAnswerResult } from "@/modules/coaching/domain/coach-contract";
import { parseCodeAnswer } from "@/modules/rounds/domain/code-answer";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { InlineError } from "@/shared/components/inline-error";
import { Button } from "@/shared/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";
import { readJson } from "@/shared/lib/fetch-json";
import { toUserMessage } from "@/shared/lib/user-facing-error";

/** Coaching for one answer in the transcript, fetched when first opened. */
export function TurnCoaching({
  question,
  answer,
  roundType,
  practiceMode,
  sessionId,
  turnIndex,
}: {
  question: string;
  answer: string;
  roundType: InterviewRoundType | undefined;
  practiceMode: "text" | "voice";
  /** With `turnIndex`, lets the server cache the result. */
  sessionId: string;
  turnIndex: number;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SuggestedAnswerResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/coach/suggested-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          answer,
          roundType,
          answerMode: parseCodeAnswer(answer)
            ? "code"
            : practiceMode === "voice"
              ? "speech"
              : "text",
          sessionId,
          turnIndex,
        }),
      });
      setResult(await readJson<SuggestedAnswerResult>(response));
    } catch (err) {
      setError(toUserMessage(err, "Could not generate a stronger answer."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Collapsible
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next && !result && !loading) void load();
      }}
      className="mt-1.5 w-full max-w-2xl"
    >
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 text-xs">
          <Lightbulb />
          {open ? "Hide coaching" : "See a stronger answer"}
        </Button>
      </CollapsibleTrigger>

      <CollapsibleContent className="mt-2 space-y-3 border-t border-border pt-3">
        {loading && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-primary"
              aria-hidden
            />
            Coaching this answer…
          </p>
        )}
        {error && <InlineError className="text-xs">{error}</InlineError>}
        {result && <CoachingResult result={result} />}
      </CollapsibleContent>
    </Collapsible>
  );
}
