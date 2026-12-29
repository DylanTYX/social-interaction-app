"use client";

import { type ReactNode, useMemo } from "react";

import { NewInterviewButton } from "@/app/dashboard/_components/new-interview-button";
import { useSuggestedSession } from "@/app/dashboard/_hooks/use-suggested-session";
import { aggregateCoverage } from "@/modules/assessment/domain/competencies";
import { summariseDelivery } from "@/modules/progress/domain/progress-insights";
import {
  computeSessionStats,
  formatPracticeMinutes,
  STATS_WINDOW,
} from "@/modules/progress/domain/session-stats";
import { useRubricBreakdown } from "@/modules/progress/hooks/use-rubric-breakdown";
import { parseDeliverySnapshots } from "@/modules/sessions/domain/session-launch-meta";
import { type InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { useInterviewHistory } from "@/modules/sessions/hooks/use-interview-history";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { StatTile } from "@/shared/components/stat-tile";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatScore } from "@/shared/lib/format";
import { CONTENT_ENTER } from "@/shared/lib/motion";

import { NextPracticeCard } from "./_components/next-practice-card";
import { NotTrackedSection } from "./_components/not-tracked-section";
import { RoundProgressSection } from "./_components/round-progress-section";
import { VoiceDeliveryCard } from "./_components/voice-delivery-card";
import { useRoundProgress } from "./_hooks/use-round-progress";

function Frame({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <PageContainer className={className}>
      <PageHeader
        title="Analytics"
        description="How you are improving in each kind of round, and what to practise next."
        actions={<NewInterviewButton />}
      />
      {children}
    </PageContainer>
  );
}

function countDaysActive(sessions: InterviewSessionSummary[]): number {
  const days = sessions
    .map((session) => new Date(session.createdAt))
    .filter((date) => !Number.isNaN(date.getTime()))
    .map((date) => date.toDateString());
  return new Set(days).size;
}

function summariseVoiceDelivery(sessions: InterviewSessionSummary[]) {
  return summariseDelivery(
    sessions
      .filter((session) => session.practiceMode === "voice")
      .flatMap((session) =>
        parseDeliverySnapshots(
          (session.metrics as Record<string, unknown> | null | undefined)
            ?.deliverySnapshots,
        ),
      ),
  );
}

export default function AnalyticsPage() {
  const { sessions, status, error, refresh } =
    useInterviewHistory(STATS_WINDOW);
  const rubric = useRubricBreakdown();
  const rounds = useRoundProgress(sessions, rubric.rounds);
  const suggestion = useSuggestedSession(sessions);

  const stats = useMemo(() => computeSessionStats(sessions), [sessions]);
  const daysActive = useMemo(() => countDaysActive(sessions), [sessions]);
  const delivery = useMemo(() => summariseVoiceDelivery(sessions), [sessions]);
  const coverage = useMemo(
    () => aggregateCoverage(sessions.map((entry) => entry.competencyCoverage)),
    [sessions],
  );

  if (status === "error") {
    return (
      <Frame>
        <ErrorStateCard
          title="Couldn't load your analytics"
          description={error}
          onRetry={() => void refresh()}
        />
      </Frame>
    );
  }

  if (sessions.length === 0) {
    return (
      <Frame>
        {status === "loading" ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-28 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-80 rounded-xl" />
          </>
        ) : (
          <EmptyStateCard
            title="Your progress will show up here"
            description="Complete a few interviews. Each round type gets its own score trend, rubric breakdown and evidence gaps."
            primaryAction={{ label: "New interview", href: "/simulate/setup" }}
          />
        )}
      </Frame>
    );
  }

  return (
    <Frame className={CONTENT_ENTER}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile
          label="Average score"
          value={formatScore(stats.averageScore)}
          caption="All round types together"
        />
        <StatTile
          label="Scored sessions"
          value={stats.completed}
          caption={`Of ${stats.total} session${stats.total === 1 ? "" : "s"}`}
        />
        <StatTile
          label="Practice time"
          value={formatPracticeMinutes(stats.totalMinutes)}
          caption={`Across ${daysActive} day${daysActive === 1 ? "" : "s"}`}
        />
      </div>

      <RoundProgressSection
        rounds={rounds}
        rubricStatus={rubric.status}
        onRetryRubric={() => void rubric.refresh()}
      />
      <VoiceDeliveryCard summary={delivery} />
      <NextPracticeCard suggestion={suggestion} coverage={coverage} />
      <NotTrackedSection />
    </Frame>
  );
}
