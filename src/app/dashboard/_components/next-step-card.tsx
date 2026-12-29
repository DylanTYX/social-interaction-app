import { ArrowRight, PlayCircle } from "lucide-react";
import Link from "next/link";

import type { getSuggestedNextSession } from "@/modules/progress/domain/recommendations";
import { sessionHref } from "@/modules/sessions/components/session-href";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";

/** The one thing to do next: resume an unfinished interview, or start one. */
export function NextStepCard({
  inProgress,
  suggestion,
}: {
  inProgress: InterviewSessionSummary | undefined;
  suggestion: ReturnType<typeof getSuggestedNextSession>;
}) {
  return (
    <Card
      data-tour="next-step"
      className="border-primary-border bg-primary-subtle py-5"
    >
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
            {inProgress
              ? "You have an interview in progress"
              : (suggestion?.title ?? "Start a practice interview")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {inProgress
              ? `${displayTitle(inProgress)} · ${inProgress.personaName}`
              : (suggestion?.reason ??
                "Set up a round, pick an interviewer, and go.")}
          </p>
        </div>
        <Button asChild size="lg">
          {inProgress ? (
            <Link href={sessionHref(inProgress)}>
              <PlayCircle />
              Resume interview
            </Link>
          ) : (
            <Link href={suggestion?.href ?? "/simulate/setup"}>
              Start interview
              <ArrowRight />
            </Link>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
