"use client";

import { use } from "react";

import { ReportLoadError } from "@/modules/reports/components/report-load-error";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { LoadingRegion } from "@/shared/components/page-skeletons";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CONTENT_ENTER } from "@/shared/lib/motion";

import { DayFocusBanner } from "./_components/day-focus-banner";
import { LoopRoundReport } from "./_components/loop-round-report";
import { useLoopReport } from "./_hooks/use-loop-report";

/** A full day on one page: the one thing to work on, then each round. */
export default function LoopReportPage({
  params,
}: {
  params: Promise<{ loopId: string }>;
}) {
  const { loopId } = use(params);
  const { report, error, retry } = useLoopReport(loopId);

  if (!report && !error) {
    return (
      <PageContainer>
        <PageHeader title="Your full day" />
        <LoadingRegion className="space-y-6">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </LoadingRegion>
      </PageContainer>
    );
  }

  if (error || !report || report.rounds.length === 0) {
    return (
      <PageContainer>
        <PageHeader title="Your full day" />
        <ReportLoadError
          title="Couldn't load this day"
          description={error ?? "There are no rounds to report on yet."}
          onRetry={error ? retry : undefined}
        />
      </PageContainer>
    );
  }

  const { rounds, totals } = report;
  const facts = [
    `${totals.roundsCompleted} of ${totals.roundsTotal} rounds done`,
    `${totals.totalTurns} answer${totals.totalTurns === 1 ? "" : "s"}`,
    totals.totalMinutes > 0 && `${totals.totalMinutes} min`,
  ].filter(Boolean);

  return (
    <PageContainer className={CONTENT_ENTER}>
      <PageHeader title="Your full day" description={facts.join(" · ")} />

      <DayFocusBanner rounds={rounds} />

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Round by round
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Each type of round is marked on different things, so the scores are
            not added up or averaged.
          </p>
        </div>
        {rounds.map((round) => (
          <LoopRoundReport key={round.sessionId} round={round} />
        ))}
      </section>
    </PageContainer>
  );
}
