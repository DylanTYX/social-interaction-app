"use client";

import { Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  computePracticeProgress,
  loadWeeklyGoal,
  saveWeeklyGoal,
  WEEKLY_GOAL_OPTIONS,
} from "@/modules/progress/domain/practice-goals";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { Figure, FigureUnit } from "@/shared/components/figure";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { ProgressBar } from "@/shared/components/progress-bar";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Toggle } from "@/shared/components/ui/toggle";
import { cn } from "@/shared/lib/utils";

const DAY_NAMES: Record<string, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

/** This week's practice against the goal you set. */
export function GoalsCard({
  sessions,
}: {
  sessions: InterviewSessionSummary[];
}) {
  const [goal, setGoal] = useState<number | null>(null);

  useEffect(() => {
    // After mount, so the first client paint matches the server's.
    const id = window.setTimeout(() => setGoal(loadWeeklyGoal()), 0);
    return () => window.clearTimeout(id);
  }, []);

  const progress = useMemo(() => computePracticeProgress(sessions), [sessions]);

  const effectiveGoal = goal ?? 3;
  const complete = progress.thisWeek >= effectiveGoal;
  const remaining = Math.max(0, effectiveGoal - progress.thisWeek);

  const handleGoalChange = (next: number) => {
    setGoal(next);
    saveWeeklyGoal(next);
  };

  return (
    <Card data-tour="goals" className="gap-0 py-0">
      <CardContent className="space-y-5 px-5 py-5">
        <div>
          <Figure>
            {progress.thisWeek}
            <FigureUnit className="ml-1.5 text-base">
              of {effectiveGoal} session{effectiveGoal === 1 ? "" : "s"}
            </FigureUnit>
          </Figure>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
            {complete ? (
              <>
                <Check className="h-4 w-4 text-success" aria-hidden />
                Goal met this week
              </>
            ) : (
              `${remaining} more to reach your goal this week`
            )}
          </p>
          <ProgressBar
            percent={Math.min(1, progress.thisWeek / effectiveGoal) * 100}
            tone={complete ? "success" : "primary"}
            className="mt-3"
            fillClassName="transition-[width] duration-700 ease-soft"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={effectiveGoal}
            aria-valuenow={Math.min(progress.thisWeek, effectiveGoal)}
            aria-label="Sessions this week"
          />
        </div>

        <ol className="grid grid-cols-7 gap-1.5" aria-label="This week by day">
          {progress.days.map((day) => (
            <li key={day.date} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  "text-xs",
                  day.isToday
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground",
                )}
                aria-hidden
              >
                {day.label.charAt(0)}
              </span>
              <span
                className={cn(
                  "flex h-8 w-full items-center justify-center rounded-md text-xs font-semibold tabular-nums",
                  day.sessions > 0
                    ? "bg-primary text-white"
                    : day.isFuture
                      ? "border border-dashed border-border"
                      : "bg-muted",
                  day.isToday &&
                    day.sessions === 0 &&
                    "ring-2 ring-primary-border",
                )}
                aria-label={`${DAY_NAMES[day.label]}${day.isToday ? ", today" : ""}: ${
                  day.sessions === 0
                    ? day.isFuture
                      ? "still to come"
                      : "no practice"
                    : `${day.sessions} session${day.sessions === 1 ? "" : "s"}`
                }`}
              >
                {day.sessions > 1 ? day.sessions : ""}
              </span>
            </li>
          ))}
        </ol>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className={PANEL_LABEL}>Weekly goal</span>
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Weekly goal"
          >
            {WEEKLY_GOAL_OPTIONS.map((option) => (
              <Toggle
                key={option}
                pressed={effectiveGoal === option}
                onPressedChange={() => handleGoalChange(option)}
                aria-label={`Set weekly goal to ${option} sessions`}
                className="size-7 min-w-0 px-0 text-xs font-semibold text-muted-foreground ring-1 ring-border tabular-nums hover:bg-muted/50 data-[state=on]:bg-primary data-[state=on]:text-white data-[state=on]:ring-0 data-[state=on]:focus-visible:ring-[3px]"
              >
                {option}
              </Toggle>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
