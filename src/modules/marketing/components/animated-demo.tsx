"use client";

import { Loader2, Send } from "lucide-react";
import { useEffect, useRef } from "react";

import { LandingPanel } from "@/modules/marketing/components/landing-layout";
import {
  type DemoReading,
  SCRIPT,
} from "@/modules/marketing/domain/demo-script";
import { useDemoPlayback } from "@/modules/marketing/hooks/use-demo-playback";
import { RoundTag } from "@/modules/rounds/components/round-tag";
import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";

import { DemoBubble } from "./demo-bubble";
import { DemoCoachingRail } from "./demo-coaching-rail";

const TARGET_QUESTIONS = 6;

/** For each turn, which answer it is; -1 for the interviewer's. */
const ANSWER_INDEX = SCRIPT.map((turn, index) =>
  turn.role === "user"
    ? SCRIPT.slice(0, index).filter((earlier) => earlier.role === "user").length
    : -1,
);

const READINGS = SCRIPT.flatMap((turn) =>
  turn.role === "user" ? [turn.reading] : [],
);

const CHIP_TONE: Record<DemoReading["tone"], string> = {
  positive: "border-success-border bg-success-subtle text-success-emphasis",
  constructive: "border-warning-border bg-warning-subtle text-warning-emphasis",
  neutral: "border-border bg-muted/50 text-foreground/80",
};

/** The interview screen, playing a short scripted exchange. */
export function AnimatedDemo() {
  const { shown, typedChars, scored } = useDemoPlayback();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const readings = READINGS.slice(0, scored);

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
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5 text-[13.5px] font-medium text-foreground">
          <RoundTag type="behavioral" />
          <span className="truncate font-normal text-muted-foreground">
            Senior Product Engineer · Acme
          </span>
        </div>
        <Badge variant="outline" className="h-6 font-semibold tabular-nums">
          Question {Math.min(scored + 1, TARGET_QUESTIONS)} of ~
          {TARGET_QUESTIONS}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_368px]">
        <div
          ref={scrollRef}
          className="flex h-75 flex-col gap-3.5 overflow-y-auto scroll-smooth p-5 md:h-95"
        >
          {SCRIPT.slice(0, shown).map((turn, index) => {
            const isLast = index === shown - 1;
            if (turn.role === "ai") {
              const streaming = isLast && typedChars < turn.content.length;
              return (
                <DemoBubble
                  key={index}
                  from="interviewer"
                  content={
                    isLast ? turn.content.slice(0, typedChars) : turn.content
                  }
                  typing={streaming}
                />
              );
            }
            const settled = ANSWER_INDEX[index] < scored;
            return (
              <DemoBubble key={index} from="you" content={turn.content}>
                <p
                  key={settled ? "settled" : "pending"}
                  className={cn(
                    "mt-1.5 max-w-full rounded-lg border px-3 py-1.5 text-xs leading-relaxed",
                    settled
                      ? cn(
                          "animate-in fade-in-0 slide-in-from-top-1 duration-200",
                          CHIP_TONE[turn.reading.tone],
                        )
                      : "border-border bg-muted/50 text-muted-foreground",
                  )}
                >
                  {settled ? (
                    turn.reading.hint
                  ) : (
                    <>
                      <Loader2
                        className="mr-1.5 inline h-3 w-3 animate-spin text-primary"
                        aria-hidden
                      />
                      Coach is reviewing your answer…
                    </>
                  )}
                </p>
              </DemoBubble>
            );
          })}
        </div>

        <DemoCoachingRail readings={readings} />
      </div>

      <div className="flex items-end gap-2.5 border-t border-border px-4 py-3">
        <div className="flex h-11 flex-1 items-center rounded-md border border-border px-3 text-[13.5px] text-muted-foreground">
          Your answer…
        </div>
        <span
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"
          aria-hidden="true"
        >
          <Send className="h-4 w-4" />
        </span>
      </div>
    </LandingPanel>
  );
}
