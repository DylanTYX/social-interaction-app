"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { getMetricTone } from "@/modules/interview/domain/interview-stage-labels";
import type { InterviewTurnState } from "@/modules/interview/hooks/use-interview-turn-state";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

import { LiveFeedbackSidebar } from "./live-feedback-sidebar";

/** The collapsible live-coaching rail on the right of both interview screens. */
export function CoachingRail({
  open,
  onOpenChange,
  turn,
  mode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  turn: InterviewTurnState;
  mode: PracticeMode;
}) {
  return (
    <div
      className={cn(
        "relative hidden shrink-0 border-l border-border transition-[width] duration-300 ease-soft xl:block",
        open ? "w-112 bg-transparent" : "w-12 bg-card",
      )}
    >
      {/* Clipped here, not on the parent, so the toggle can overhang the edge. */}
      <div className="h-full w-full overflow-hidden">
        {/* Kept mounted so the animating width reveals it. */}
        <div
          inert={!open}
          aria-hidden={!open}
          className={cn(
            "h-full w-112 p-4 transition-opacity duration-200 ease-soft",
            open ? "opacity-100 delay-100" : "opacity-0",
          )}
        >
          <LiveFeedbackSidebar
            metrics={turn.metrics}
            analyses={turn.analyses}
            followupPrompt={turn.lastFollowupPrompt}
            trendNote={getMetricTone(turn.metrics)}
            mode={mode}
            delivery={turn.deliverySnapshots}
          />
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon-sm"
        className={cn(
          "absolute top-1/2 z-10 -translate-y-1/2 rounded-full border border-border bg-card",
          "transition-[left] duration-300 ease-soft",
          open ? "left-0 -translate-x-1/2" : "left-1/2 -translate-x-1/2",
        )}
        onClick={() => onOpenChange(!open)}
        aria-label={open ? "Collapse live coaching" : "Expand live coaching"}
        aria-expanded={open}
      >
        {open ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
