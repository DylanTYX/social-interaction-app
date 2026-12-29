"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  type HeuristicFeedback,
  scoreAnswerHeuristically,
} from "@/modules/assessment/domain/answer-heuristics";
import { formatScore } from "@/modules/assessment/domain/score-display";
import {
  LandingPanel,
  SquareListItem,
} from "@/modules/marketing/components/landing-layout";
import { RoundTag } from "@/modules/rounds/components/round-tag";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { useCountUp } from "@/shared/hooks/use-count-up";
import { cn } from "@/shared/lib/utils";

const SAMPLE_QUESTIONS = [
  "Tell me about a time you led a project under a tight deadline.",
  "Describe a time you disagreed with a teammate. How did you handle it?",
  "Tell me about a goal you failed to reach. What did you learn?",
];

const MIN_ANSWER_LENGTH = 10;

function scoreBand(score: number): { label: string; className: string } {
  if (score >= 80) {
    return {
      label: "Strong answer",
      className: "bg-success-muted text-success-emphasis",
    };
  }
  if (score >= 60) {
    return {
      label: "Solid start",
      className: "bg-primary-subtle text-primary",
    };
  }
  return {
    label: "Room to grow",
    className: "bg-warning-muted text-warning-emphasis",
  };
}

/** One question, answered in the browser, scored by the heuristic. */
export function TryQuestion() {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<HeuristicFeedback | null>(null);
  const {
    value: displayScore,
    start: startScoreCount,
    reset: resetScoreCount,
  } = useCountUp(700);

  const question = SAMPLE_QUESTIONS[questionIndex];
  const band = scoreBand(feedback?.score ?? 0);
  const ready = answer.trim().length >= MIN_ANSWER_LENGTH;
  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  const handleScore = () => {
    if (!ready) return;
    const result = scoreAnswerHeuristically(answer);
    setFeedback(result);
    startScoreCount(result.score);
  };

  const handleReset = () => {
    setAnswer("");
    setFeedback(null);
    resetScoreCount();
    setQuestionIndex((index) => (index + 1) % SAMPLE_QUESTIONS.length);
  };

  return (
    <LandingPanel className="flex flex-col overflow-hidden lg:min-h-120">
      <div className="flex flex-col gap-2 border-b border-border px-5.5 py-4.5">
        <RoundTag type="behavioral" className="self-start" />
        <p className="font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-foreground">
          {question}
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 px-5.5 pt-5 pb-5.5">
        <Label htmlFor="try-answer" className="sr-only">
          Your answer
        </Label>
        <Textarea
          id="try-answer"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Type how you'd actually answer this…"
          rows={5}
          className="min-h-33 flex-1 resize-y bg-muted/50 p-3.5 leading-relaxed focus-visible:bg-background md:text-base"
        />

        {!feedback ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              {ready
                ? `${wordCount} ${wordCount === 1 ? "word" : "words"}`
                : "Write a sentence or two to get a score"}
            </span>
            <Button onClick={handleScore} disabled={!ready}>
              Score my answer
              <ArrowRight />
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5" aria-live="polite">
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  "flex size-15 shrink-0 items-center justify-center rounded-xl font-display text-2xl font-semibold tabular-nums",
                  band.className,
                )}
              >
                {formatScore(displayScore)}
              </div>
              <div>
                <p className="text-base font-semibold text-foreground">
                  {band.label}
                </p>
                <p className="text-sm text-muted-foreground">
                  Out of 5. A quick check of your wording, not your full marks
                </p>
              </div>
            </div>

            {(feedback.strengths.length > 0 || feedback.tips.length > 0) && (
              <ul className="flex flex-col gap-2">
                {feedback.strengths.map((item) => (
                  <SquareListItem
                    key={item}
                    markClassName="bg-success"
                    className="gap-2.5 text-sm"
                  >
                    {item}
                  </SquareListItem>
                ))}
                {feedback.tips.map((item) => (
                  <SquareListItem
                    key={item}
                    markClassName="bg-warning"
                    className="gap-2.5 text-sm"
                  >
                    {item}
                  </SquareListItem>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button
                type="button"
                variant="link"
                size="inline"
                onClick={handleReset}
              >
                Try another question
              </Button>
              <Button variant="outline" asChild>
                <Link href="/auth/register">Get the full report</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </LandingPanel>
  );
}
