"use client";

import { Lightbulb } from "lucide-react";
import { useState } from "react";

import { CoachingResult } from "@/modules/coaching/components/coaching-result";
import type { SuggestedAnswerResult } from "@/modules/coaching/domain/coach-contract";
import { ActivityLine } from "@/modules/interview/components/chat/activity-line";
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

/** Coaching for one answer, fetched when first opened. */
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
      setError(
        toUserMessage(err, "Couldn't write a stronger version. Try again."),
      );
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
      className="print:hidden"
    >
      <CollapsibleTrigger asChild>
        <Button variant="outline" size="sm">
          <Lightbulb />
          {open ? "Hide the stronger version" : "See a stronger version"}
        </Button>
      </CollapsibleTrigger>

      <CollapsibleContent className="mt-4 space-y-3">
        {loading && <ActivityLine>Rewriting your answer…</ActivityLine>}
        {error && <InlineError>{error}</InlineError>}
        {result && <CoachingResult result={result} />}
      </CollapsibleContent>
    </Collapsible>
  );
}
