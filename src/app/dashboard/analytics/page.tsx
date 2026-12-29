"use client";

import { type ReactNode, useMemo } from "react";

import { aggregateCoverage } from "@/modules/assessment/domain/competencies";
import { summariseDelivery } from "@/modules/progress/domain/progress-insights";
import { buildRoundProgress } from "@/modules/progress/domain/round-progress";
import {
  computeSessionStats,
  formatPracticeMinutes,
  STATS_WINDOW,
} from "@/modules/progress/domain/session-stats";
import { useRubricBreakdown } from "@/modules/progress/hooks/use-rubric-breakdown";
import { readDeliverySnapshots } from "@/modules/sessions/domain/delivery";
import { type InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { useInterviewHistory } from "@/modules/sessions/hooks/use-interview-history";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { Figure } from "@/shared/components/figure";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CONTENT_ENTER } from "@/shared/lib/motion";

import { RoundProgressSection } from "./_components/round-progress-section";
import { UntouchedTopicsCard } from "./_components/untouched-topics-card";
import { VoiceDeliveryCard } from "./_components/voice-delivery-card";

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
        title="Progress"
        description="Each type of interview is marked on different things, so each is tracked on its own."
      />
      {children}
    </PageContainer>
  );
}

function summariseVoiceDelivery(sessions: InterviewSessionSummary[]) {
  return summariseDelivery(
    sessions
      .filter((session) => session.practiceMode === "voice")
      .flatMap((session) => readDeliverySnapshots(session.metrics)),
  );
}

export default function ProgressPage() {
  const { sessions, status, error, refresh } =
    useInterviewHistory(STATS_WINDOW);
  const rubric = useRubricBreakdown();
  const rounds = useMemo(
    () => buildRoundProgress(sessions, rubric.rounds),
    [sessions, rubric.rounds],
  );

  const stats = useMemo(() => computeSessionStats(sessions), [sessions]);
  const delivery = useMemo(() => summariseVoiceDelivery(sessions), [sessions]);
  const coverage = useMemo(
    () => aggregateCoverage(sessions.map((entry) => entry.competencyCoverage)),
    [sessions],
  );

  if (status === "error") {
    return (
      <Frame>
        <ErrorStateCard
          title="Couldn't load your progress"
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
            <div className="grid max-w-2xl grid-cols-3 gap-6">
              {[0, 1, 2].map((index) => (
                <div key={index} className="space-y-2.5">
                  <Skeleton className="h-9 w-16" />
                  <Skeleton className="h-4 w-24 max-w-full" />
                </div>
              ))}
            </div>
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-72 rounded-xl" />
          </>
        ) : (
          <EmptyStateCard
            title="Your progress will show up here"
            description="Finish an interview to see your score, what it is made of and how it changes."
            primaryAction={{ label: "New interview", href: "/simulate/setup" }}
          />
        )}
      </Frame>
    );
  }

  return (
    <Frame className={CONTENT_ENTER}>
      <dl className="grid max-w-2xl grid-cols-3 gap-6">
        {[
          ["Interviews", stats.total],
          ["Practice time", formatPracticeMinutes(stats.totalMinutes)],
          ["Days practised", stats.daysActive],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-2">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <Figure as="dd" size="4xl" className="max-sm:text-2xl">
              {value}
            </Figure>
          </div>
        ))}
      </dl>

      <RoundProgressSection
        rounds={rounds}
        rubricStatus={rubric.status}
        onRetryRubric={() => void rubric.refresh()}
      />
      <VoiceDeliveryCard summary={delivery} />
      <UntouchedTopicsCard coverage={coverage} />
    </Frame>
  );
}
