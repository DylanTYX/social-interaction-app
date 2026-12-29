"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";

import {
  countThisWeek,
  DEFAULT_WEEKLY_GOAL,
  loadWeeklyGoal,
  saveWeeklyGoal,
  WEEKLY_GOAL_OPTIONS,
} from "@/modules/progress/domain/practice-goals";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";

/** This week's interviews against the goal you set. */
export function WeeklyGoal({
  sessions,
}: {
  sessions: readonly InterviewSessionSummary[];
}) {
  const [goal, setGoal] = useState(DEFAULT_WEEKLY_GOAL);

  useEffect(() => {
    // After mount, so the first client paint matches the server's.
    const id = window.setTimeout(() => setGoal(loadWeeklyGoal()), 0);
    return () => window.clearTimeout(id);
  }, []);

  const done = countThisWeek(sessions);

  const changeGoal = (next: number) => {
    setGoal(next);
    saveWeeklyGoal(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="flex gap-2" aria-hidden>
        {Array.from({ length: goal }, (_, index) => (
          <span
            key={index}
            className={cn(
              "flex size-7 items-center justify-center rounded-full",
              index < done
                ? "bg-primary text-primary-foreground"
                : "border-2 border-dashed border-input",
            )}
          >
            {index < done && <Check className="size-4" />}
          </span>
        ))}
      </span>
      <p className="text-sm text-foreground">
        {done > goal
          ? `${done} done, ${done - goal} over your goal`
          : `${done} of ${goal} done`}
      </p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="link" size="inline" className="text-sm">
            Change goal
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {WEEKLY_GOAL_OPTIONS.map((option) => (
            <DropdownMenuItem key={option} onSelect={() => changeGoal(option)}>
              {option} interviews a week
              {option === goal && <Check className="ml-auto" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
