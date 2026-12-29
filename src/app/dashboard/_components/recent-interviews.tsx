import Link from "next/link";
import type { ReactNode } from "react";

import { formatScore } from "@/modules/assessment/domain/score-display";
import { sessionHref } from "@/modules/sessions/components/session-href";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import type { useInterviewHistory } from "@/modules/sessions/hooks/use-interview-history";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { SectionHeader } from "@/shared/components/page-header";
import { SessionListSkeleton } from "@/shared/components/page-skeletons";
import { formatRelativeDate } from "@/shared/lib/format";

const RECENT_COUNT = 4;

/** The latest few interviews, each linking to its report. */
export function RecentInterviews({
  history: { sessions, status, error, refresh },
}: {
  history: Pick<
    ReturnType<typeof useInterviewHistory>,
    "sessions" | "status" | "error" | "refresh"
  >;
}) {
  let content: ReactNode;
  if (status === "error") {
    content = (
      <ErrorStateCard
        title="Couldn't load your interviews"
        description={error ?? "Something went wrong."}
        onRetry={refresh}
      />
    );
  } else if (status === "loading") {
    content = <SessionListSkeleton />;
  } else {
    content = (
      <ul className="divide-y divide-border border-y border-border">
        {sessions.slice(0, RECENT_COUNT).map((session) => (
          <li key={session.id}>
            <RecentInterviewRow session={session} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="space-y-3">
      <SectionHeader
        title="Recent interviews"
        link={{ label: "See all", href: "/dashboard/sessions" }}
      />
      {content}
    </section>
  );
}

function RecentInterviewRow({ session }: { session: InterviewSessionSummary }) {
  return (
    <Link
      href={sessionHref(session)}
      className="group flex items-center gap-4 py-3"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground transition-colors group-hover:text-primary">
          {displayTitle(session)}
        </span>
        <span className="block truncate text-sm text-muted-foreground">
          {session.personaName}, {formatRelativeDate(session.createdAt)}
        </span>
      </span>
      {session.status === "in_progress" ? (
        <span className="shrink-0 text-sm text-muted-foreground">
          Not finished
        </span>
      ) : (
        <span className="shrink-0 font-semibold text-foreground tabular-nums">
          {formatScore(session.averageScore)}
          {session.averageScore !== null && (
            <span className="sr-only"> out of 5</span>
          )}
        </span>
      )}
    </Link>
  );
}
