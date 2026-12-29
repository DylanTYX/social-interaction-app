"use client";

import { use } from "react";

import { formatScore } from "@/modules/assessment/domain/score-display";
import { ReportLoadError } from "@/modules/reports/components/report-load-error";
import { RoundProgression } from "@/modules/reports/components/round-progression";
import { ROUND_TYPE_LABELS } from "@/modules/rounds/domain/interview-rounds";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { StatTile } from "@/shared/components/stat-tile";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CONTENT_ENTER } from "@/shared/lib/motion";

import { LoopRoundReport } from "./_components/loop-round-report";
import { useLoopReport } from "./_hooks/use-loop-report";

/** Every round of a full day on one page: totals, the trend, and each round. */
export default function LoopReportPage({
  params,
}: {
  params: Promise<{ loopId: string }>;
}) {
  const { loopId } = use(params);
  const { report, error } = useLoopReport(loopId);

  if (!report && !error) {
    return (
      <PageContainer>
        <PageHeader title="Your full day" />
        <Skeleton className="h-40 rounded-xl" />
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
        />
      </PageContainer>
    );
  }

  const { rounds, totals } = report;

  return (
    <PageContainer className={CONTENT_ENTER}>
      <PageHeader
        title="Your full day"
        description={`${totals.roundsCompleted} of ${totals.roundsTotal} rounds done`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile
          label="Average score"
          value={formatScore(totals.averageScore)}
          caption="Out of 5"
        />
        <StatTile label="Answers" value={totals.totalTurns} />
        <StatTile
          label="Time"
          value={totals.totalMinutes ? `${totals.totalMinutes} min` : "—"}
        />
      </div>

      <SectionCard
        title="Round by round"
        description="Each type of round is marked on different things, so small differences between them mean little."
      >
        <RoundProgression
          points={rounds.map((round) => ({
            label:
              (round.roundType && ROUND_TYPE_LABELS[round.roundType]) ??
              round.title ??
              `Round ${round.roundIndex + 1}`,
            score: round.averageScore,
          }))}
        />
      </SectionCard>

      <div className="space-y-4">
        {rounds.map((round) => (
          <LoopRoundReport key={round.sessionId} round={round} />
        ))}
      </div>
    </PageContainer>
  );
}
