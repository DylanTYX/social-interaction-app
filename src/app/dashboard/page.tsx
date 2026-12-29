"use client";

import {
  getDisplayName,
  useCurrentUser,
} from "@/modules/auth/hooks/use-current-user";
import { OnboardingTour } from "@/modules/onboarding/components/onboarding-tour";
import { WeeklyGoal } from "@/modules/progress/components/weekly-goal";
import { recommendNext } from "@/modules/progress/domain/recommendations";
import { buildRoundProgress } from "@/modules/progress/domain/round-progress";
import { STATS_WINDOW } from "@/modules/progress/domain/session-stats";
import { useRubricBreakdown } from "@/modules/progress/hooks/use-rubric-breakdown";
import { useInterviewHistory } from "@/modules/sessions/hooks/use-interview-history";
import {
  PageContainer,
  PageHeader,
  SectionHeader,
} from "@/shared/components/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";

import { NextStepBanner } from "./_components/next-step-banner";
import { RecentInterviews } from "./_components/recent-interviews";
import { ScoreTrend } from "./_components/score-trend";

/** Home: what to do next, and whether it is working. */
export default function HomePage() {
  const history = useInterviewHistory(STATS_WINDOW);
  const rubric = useRubricBreakdown();
  const { user } = useCurrentUser();
  const { sessions, status } = history;

  const [firstName] = getDisplayName(user).split(/\s+/);
  const isLoading = status === "loading" || rubric.status === "loading";
  const isNew = status === "ready" && sessions.length === 0;
  const [mostPractised] = buildRoundProgress(sessions, rubric.rounds);

  return (
    <PageContainer>
      <PageHeader title={isNew ? "Welcome" : `Welcome back, ${firstName}`} />

      {isLoading && <Skeleton className="h-52 rounded-2xl" />}
      {!isLoading && status !== "error" && (
        <NextStepBanner
          recommendation={recommendNext(sessions, rubric.rounds)}
          unfinished={sessions.find((entry) => entry.status === "in_progress")}
        />
      )}

      {!isNew && (
        <div className="grid grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <ScoreTrend progress={mostPractised} isLoading={isLoading} />
          <div className="max-lg:contents lg:space-y-10">
            <section className="space-y-3 max-lg:order-first" data-tour="goals">
              <SectionHeader title="This week" />
              <WeeklyGoal sessions={sessions} />
            </section>
            <RecentInterviews history={history} />
          </div>
        </div>
      )}

      <OnboardingTour />
    </PageContainer>
  );
}
