"use client";

import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { use } from "react";

import { ReportLoadError } from "@/modules/reports/components/report-load-error";
import { RoundProgression } from "@/modules/reports/components/round-progression";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { StatTile } from "@/shared/components/stat-tile";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatScore } from "@/shared/lib/format";
import { CONTENT_ENTER } from "@/shared/lib/motion";

import { LoopRoundReport } from "./_components/loop-round-report";
import { useLoopReport } from "./_hooks/use-loop-report";

function LoopChange({ delta }: { delta: number | null }) {
  if (delta === null) return "—";
  const Icon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="h-5 w-5 text-muted-foreground/70" aria-hidden />
      {delta > 0 ? `+${delta}` : delta}
    </span>
  );
}

/** Every round of a loop on one page: totals, the trend, and each round. */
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
        <PageHeader title="Interview loop report" />
        <Skeleton className="h-40 rounded-xl" />
      </PageContainer>
    );
  }

  if (error || !report || report.rounds.length === 0) {
    return (
      <PageContainer>
        <PageHeader title="Interview loop report" />
        <ReportLoadError
          title="Couldn't load this loop"
          description={error ?? "This loop has no rounds to report on yet."}
        />
      </PageContainer>
    );
  }

  const { rounds, totals } = report;

  return (
    <PageContainer className={CONTENT_ENTER}>
      <PageHeader
        title="Interview loop report"
        description={`${totals.roundsCompleted} of ${totals.roundsTotal} rounds complete`}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Average score"
          value={formatScore(totals.averageScore)}
        />
        <StatTile
          label="Change across loop"
          value={<LoopChange delta={totals.delta} />}
        />
        <StatTile label="Answers" value={totals.totalTurns} />
        <StatTile
          label="Interview time"
          value={totals.totalMinutes ? `${totals.totalMinutes} min` : "—"}
        />
      </div>

      <SectionCard
        title="Progression across rounds"
        description="Each round is scored independently against its own rubric, so compare the shape of the trend rather than the absolute values."
      >
        <RoundProgression
          points={rounds.map((round) => ({
            label: round.title ?? `Round ${round.roundIndex + 1}`,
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
