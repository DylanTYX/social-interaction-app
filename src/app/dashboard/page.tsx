"use client";

import {
  getDisplayName,
  useCurrentUser,
} from "@/modules/auth/hooks/use-current-user";
import { OnboardingDialog } from "@/modules/onboarding/components/onboarding-dialog";
import { OnboardingTour } from "@/modules/onboarding/components/onboarding-tour";
import { GoalsCard } from "@/modules/progress/components/goals-card";
import { STATS_WINDOW } from "@/modules/progress/domain/session-stats";
import { useInterviewHistory } from "@/modules/sessions/hooks/use-interview-history";
import {
  PageContainer,
  PageHeader,
  SectionHeader,
} from "@/shared/components/page-header";

import { NextStepCard } from "./_components/next-step-card";
import { ProgressTiles } from "./_components/progress-tiles";
import { RecentSessions } from "./_components/recent-sessions";
import { useSuggestedSession } from "./_hooks/use-suggested-session";

/** The dashboard home. */
export default function DashboardPage() {
  const history = useInterviewHistory(STATS_WINDOW);
  const { sessions, status } = history;
  const { user } = useCurrentUser();
  const suggestion = useSuggestedSession(sessions);

  const [firstName] = getDisplayName(user).split(/\s+/);
  const hasError = status === "error";

  return (
    <PageContainer>
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Pick up where you left off, or start something new."
      />

      <NextStepCard
        inProgress={sessions.find(
          (session) => session.status === "in_progress",
        )}
        suggestion={suggestion}
      />
      <ProgressTiles sessions={sessions} hasError={hasError} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <RecentSessions history={history} />
        <section className="space-y-4">
          <SectionHeader title="This week" />
          {status !== "loading" && !hasError && (
            <GoalsCard sessions={sessions} />
          )}
        </section>
      </div>

      <OnboardingDialog />
      <OnboardingTour />
    </PageContainer>
  );
}
