"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";

import { splitProblemStatement } from "@/modules/interview/domain/problem-statement";
import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import {
  saveSelfRating,
  SELF_RATINGS,
} from "@/modules/sessions/domain/self-rating";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { Button } from "@/shared/components/ui/button";
import { ChoiceCard, ChoiceCards } from "@/shared/components/ui/choice-cards";

import { QuestionProgress } from "./question-progress";

/**
 * Shown after the last answer. Asking for a guess before the score lets the
 * report show how the two compare.
 */
export function FinishedScreen({
  screen: { bootstrap, turn, goToReport },
  closingLine,
}: {
  screen: InterviewScreen;
  closingLine: string | null;
}) {
  const { sessionId, personaConfig } = bootstrap;
  const [rating, setRating] = useState<string | null>(null);

  const showReport = () => {
    if (sessionId && rating) saveSelfRating(sessionId, Number(rating));
    goToReport();
  };

  return (
    <main className="flex min-h-dvh flex-col items-center bg-navy px-4 py-6 text-white">
      <QuestionProgress progress={turn.progress} onDark />
      <div className="flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 py-8 text-center">
        <InitialsAvatar
          name={personaConfig.name}
          className="size-20 text-2xl"
        />
        <h1 className="font-display text-2xl leading-snug font-semibold text-balance sm:text-3xl">
          {closingLine
            ? splitProblemStatement(closingLine).spoken
            : `That is everything from ${personaConfig.name}.`}
        </h1>

        <div className="w-full">
          <p id="self-rating" className="mb-4 text-base text-white/80">
            How do you think it went?
          </p>
          <ChoiceCards
            aria-labelledby="self-rating"
            value={rating}
            onValueChange={setRating}
            className="grid-cols-5 gap-2 sm:gap-3"
          >
            {SELF_RATINGS.map(({ value, label }) => (
              <ChoiceCard
                key={value}
                value={String(value)}
                className="border-white/20 bg-white/5 px-1 py-4 text-center text-white hover:border-white/50 data-[state=checked]:border-white data-[state=checked]:bg-white data-[state=checked]:text-navy data-[state=checked]:ring-0"
              >
                <span className="block font-display text-2xl font-semibold">
                  {value}
                </span>
                <span className="mt-1 block text-[11px] leading-tight sm:text-xs">
                  {label}
                </span>
              </ChoiceCard>
            ))}
          </ChoiceCards>
        </div>

        <Button
          size="lg"
          onClick={showReport}
          className="h-12 rounded-full bg-white px-7 text-base text-navy hover:bg-white/90"
        >
          See your report
          <ArrowRight />
        </Button>
      </div>
    </main>
  );
}
