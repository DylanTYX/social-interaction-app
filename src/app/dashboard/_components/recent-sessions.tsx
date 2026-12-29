import Link from "next/link";
import type { ReactNode } from "react";

import { PracticeModeLabel } from "@/modules/sessions/components/practice-mode-label";
import { sessionHref } from "@/modules/sessions/components/session-href";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import type { useInterviewHistory } from "@/modules/sessions/hooks/use-interview-history";
import { EmptyStateCard } from "@/shared/components/empty-state-card";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { Figure } from "@/shared/components/figure";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { SectionHeader } from "@/shared/components/page-header";
import { SessionListSkeleton } from "@/shared/components/page-skeletons";
import { Card } from "@/shared/components/ui/card";
import { formatRelativeDate } from "@/shared/lib/format";
import { CONTENT_ENTER, ROW_ENTER, staggerDelay } from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

const RECENT_COUNT = 5;

/** The latest few sessions, each linking to where it left off. */
export function RecentSessions({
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
        title="Couldn't load your sessions"
        description={error ?? "Something went wrong."}
        onRetry={refresh}
      />
    );
  } else if (status === "loading") {
    content = (
      <Card className="gap-0 py-2">
        <SessionListSkeleton />
      </Card>
    );
  } else if (sessions.length === 0) {
    content = (
      <EmptyStateCard
        title="No sessions yet"
        description="Your first interview will show up here."
      />
    );
  } else {
    content = (
      <Card className="gap-0 py-2">
        <div className={cn("divide-y divide-border", CONTENT_ENTER)}>
          {sessions.slice(0, RECENT_COUNT).map((session, index) => (
            <RecentSessionRow
              key={session.id}
              session={session}
              style={staggerDelay(index)}
            />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <section className="space-y-4 lg:col-span-2">
      <SectionHeader
        title="Recent sessions"
        link={{ label: "View all", href: "/dashboard/sessions" }}
      />
      {content}
    </section>
  );
}

function RecentSessionRow({
  session,
  style,
}: {
  session: InterviewSessionSummary;
  style: React.CSSProperties;
}) {
  return (
    <Link
      href={sessionHref(session)}
      style={style}
      className={cn(
        "group flex items-center gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-muted/50",
        ROW_ENTER,
      )}
    >
      <InitialsAvatar name={session.personaName} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground transition-colors group-hover:text-primary">
          {displayTitle(session)}
        </p>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="truncate">{session.personaName}</span>
          <span aria-hidden>·</span>
          <span className="shrink-0">
            {formatRelativeDate(session.createdAt)}
          </span>
          <span aria-hidden>·</span>
          <PracticeModeLabel
            mode={session.practiceMode}
            className="shrink-0"
            iconClassName="h-3 w-3"
          />
        </p>
      </div>
      <div className="shrink-0 text-right">
        <Figure size="xl" className="tracking-normal">
          {session.averageScore === null ? "—" : `${session.averageScore}%`}
        </Figure>
        <p className="mt-1 text-xs text-muted-foreground">score</p>
      </div>
    </Link>
  );
}
