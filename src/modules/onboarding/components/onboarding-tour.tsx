"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { tooltipPosition } from "@/modules/onboarding/domain/tour-layout";
import { useTourOutline } from "@/modules/onboarding/hooks/use-tour-outline";
import { useTourSteps } from "@/modules/onboarding/hooks/use-tour-steps";
import { Button } from "@/shared/components/ui/button";

const TOOLTIP_WIDTH = 340;

/** A spotlight walkthrough of the dashboard. */
export function OnboardingTour() {
  const { step, index, count, isLast, next, back, finish } = useTourSteps();
  const box = useTourOutline(step);
  const [tooltipHeight, setTooltipHeight] = useState(200);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (step && tooltipRef.current) {
      setTooltipHeight(tooltipRef.current.offsetHeight);
    }
    nextButtonRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (!step) return;
    const actions: Record<string, () => void> = {
      Escape: finish,
      ArrowRight: next,
      ArrowLeft: back,
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, next, back, finish]);

  if (!step) return null;

  const position = tooltipPosition(
    box,
    { width: TOOLTIP_WIDTH, height: tooltipHeight },
    { width: window.innerWidth, height: window.innerHeight },
  );

  return (
    <div className="fixed inset-0 z-60">
      {box ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-xl transition-all duration-300 ease-soft"
          style={{
            ...box,
            boxShadow:
              "0 0 0 2px #fff, 0 0 0 4px var(--primary), 0 0 0 9999px rgb(14 26 58 / 0.6)",
          }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-navy/60" />
      )}

      <div
        ref={tooltipRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className="absolute rounded-xl border border-border bg-card p-4 shadow-soft-lg transition-[top,left] duration-300 ease-soft"
        style={{ ...position, width: TOOLTIP_WIDTH }}
      >
        <p className="text-xs font-medium text-muted-foreground tabular-nums">
          {index + 1} of {count}
        </p>
        <h2
          id="tour-title"
          className="mt-1 font-display text-lg font-semibold tracking-tight text-foreground"
        >
          {step.title}
        </h2>
        <p
          id="tour-body"
          className="mt-1 text-sm leading-relaxed text-muted-foreground"
        >
          {step.body}
        </p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={finish}>
            Skip tour
          </Button>
          <div className="flex items-center gap-2">
            {index > 0 && (
              <Button variant="outline" size="sm" onClick={back}>
                Back
              </Button>
            )}
            <Button ref={nextButtonRef} size="sm" onClick={next}>
              {isLast ? "Done" : "Next"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
