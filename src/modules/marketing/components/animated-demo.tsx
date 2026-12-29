"use client";

import { useEffect, useRef } from "react";

import { AnswerTipCard } from "@/modules/interview/components/chat/answer-tip-card";
import { QuestionProgress } from "@/modules/interview/components/chat/question-progress";
import { LandingPanel } from "@/modules/marketing/components/landing-layout";
import { SCRIPT } from "@/modules/marketing/domain/demo-script";
import { useDemoPlayback } from "@/modules/marketing/hooks/use-demo-playback";
import { RoundTag } from "@/modules/rounds/components/round-tag";

import { DemoBubble } from "./demo-bubble";

const TOTAL_QUESTIONS = 4;

/** For each turn, how many answers come before it. */
const ANSWERS_BEFORE = SCRIPT.map(
  (_, index) =>
    SCRIPT.slice(0, index).filter(({ role }) => role === "user").length,
);

/** The interview screen, playing a short scripted exchange. */
export function AnimatedDemo() {
  const { shown, typedChars, scored } = useDemoPlayback();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Keep the newest message in view as it streams.
  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [shown, typedChars, scored]);

  return (
    <LandingPanel
      className="overflow-hidden shadow-soft-lg"
      role="group"
      aria-label="The interview screen"
    >
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3.5">
        <QuestionProgress
          progress={{ answered: scored, total: TOTAL_QUESTIONS }}
        />
        <RoundTag type="behavioral" />
      </div>

      <div
        ref={scrollRef}
        className="mx-auto flex h-85 max-w-3xl flex-col gap-4 overflow-y-auto scroll-smooth p-5 md:h-95"
      >
        {SCRIPT.slice(0, shown).map((turn, index) => {
          if (turn.role === "user") {
            return (
              <DemoBubble key={index} from="you" content={turn.content}>
                <AnswerTipCard
                  tip={ANSWERS_BEFORE[index] < scored ? turn.tip : "loading"}
                  className="mt-2"
                />
              </DemoBubble>
            );
          }
          const isLast = index === shown - 1;
          return (
            <DemoBubble
              key={index}
              from="interviewer"
              content={
                isLast ? turn.content.slice(0, typedChars) : turn.content
              }
              typing={isLast && typedChars < turn.content.length}
            />
          );
        })}
      </div>
    </LandingPanel>
  );
}
