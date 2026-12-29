"use client";

import { ArrowRight, PenLine } from "lucide-react";
import { useEffect, useRef } from "react";

import type { useDrillCoaching } from "@/app/dashboard/drills/_hooks/use-drill-coaching";
import {
  CoachingResult,
  CoachingResultSkeleton,
} from "@/modules/coaching/components/coaching-result";
import { DeliveryReadout } from "@/modules/coaching/components/delivery-readout";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { CONTENT_ENTER } from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

/** The coaching on the current answer. Absent until one has been submitted. */
export function CoachingCard({
  coaching: { submittedAnswer, loading, result, error, delivery },
  answer,
  onRevise,
  onNext,
}: {
  coaching: ReturnType<typeof useDrillCoaching>;
  /** The draft as it stands now, which may have moved on since. */
  answer: string;
  onRevise: () => void;
  onNext: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!loading) return;
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [loading]);

  if (!loading && error === null && result === null) return null;

  const isOutdated = result !== null && answer.trim() !== submittedAnswer;

  return (
    <Card ref={cardRef} className={cn("scroll-mt-8", CONTENT_ENTER)}>
      <CardHeader>
        <CardTitle className="text-lg">Coaching</CardTitle>
        <CardDescription>
          {isOutdated
            ? "You have edited your answer since this feedback. Get feedback again to refresh it."
            : delivery
              ? "How it sounded, then your answer tightened, what to fix, and an example answer."
              : "Your answer tightened, what to fix, and a full example answer if you want the ceiling."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* First, because it is measured in the browser and ready before the
            coach has replied. */}
        {delivery && <DeliveryReadout metrics={delivery} />}
        {loading && <CoachingResultSkeleton />}
        {error && (
          <Alert variant="destructive" className="px-3 py-2">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {result && (
          <CoachingResult result={result} originalAnswer={submittedAnswer} />
        )}
      </CardContent>
      {result && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-6 pt-5">
          <Button
            variant="ghost"
            onClick={onRevise}
            className="text-muted-foreground"
          >
            <PenLine />
            Revise this answer
          </Button>
          <Button onClick={onNext}>
            Next question
            <ArrowRight />
          </Button>
        </div>
      )}
    </Card>
  );
}
