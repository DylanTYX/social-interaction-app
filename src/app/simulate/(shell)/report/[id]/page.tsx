"use client";

import Link from "next/link";
import { use } from "react";

import { drillCategoryForRoundType } from "@/modules/question-bank";
import { DeliveryFacts } from "@/modules/reports/components/delivery-facts";
import { ReportLoadError } from "@/modules/reports/components/report-load-error";
import { ScoreBanner } from "@/modules/reports/components/score-banner";
import { ScoreBreakdown } from "@/modules/reports/components/score-breakdown";
import { SessionNotesCard } from "@/modules/reports/components/session-notes-card";
import { readReportFigures } from "@/modules/reports/domain/session-report";
import { readSelfRating } from "@/modules/sessions/domain/self-rating";
import {
  readLaunchMeta,
  readLoopProgress,
} from "@/modules/sessions/domain/session-launch-meta";
import { SessionUsageNote } from "@/modules/usage/components/session-usage-note";
import { PageContainer } from "@/shared/components/page-header";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CONTENT_ENTER } from "@/shared/lib/motion";

import { AnswerList } from "./_components/answer-list";
import { LoopRoundCard } from "./_components/loop-round-card";
import { ReportHeader } from "./_components/report-header";
import { useSessionReport } from "./_hooks/use-session-report";

/** What the score was, why, and what to do next. */
export default function SessionReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { report, error, patchSession } = useSessionReport(id);

  if (error) {
    return (
      <PageContainer>
        <ReportLoadError
          title="Couldn't load that report"
          description={error}
        />
      </PageContainer>
    );
  }

  if (!report) {
    return (
      <PageContainer>
        <Skeleton className="h-9 w-72 max-w-full rounded-md" />
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-72 rounded-xl" />
      </PageContainer>
    );
  }

  const { session, jobDescription } = report;
  const figures = readReportFigures(report);
  const loop = readLaunchMeta(session)?.interviewLoop;

  return (
    <PageContainer className={CONTENT_ENTER}>
      <ReportHeader
        session={session}
        jobDescription={jobDescription}
        roundType={figures.roundType}
        questions={figures.answers.length}
        onSessionChange={patchSession}
      />

      <ScoreBanner
        score={figures.overall}
        selfRating={readSelfRating(session.id)}
        focus={figures.focus}
        actions={
          <Button asChild size="lg">
            <Link
              href={`/dashboard/drills?topic=${drillCategoryForRoundType(figures.roundType)}`}
            >
              Practise with one question
            </Link>
          </Button>
        }
      />

      {loop?.enabled && (
        <LoopRoundCard
          sessionId={session.id}
          loop={loop}
          loopId={readLoopProgress(session)?.loopId ?? null}
        />
      )}

      {/* On a phone the reasons for the score come before the answers. */}
      <div className="grid grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-10 lg:col-start-2 lg:row-start-1">
          <ScoreBreakdown criteria={figures.criteria} focus={figures.focus} />
          {figures.delivery && <DeliveryFacts delivery={figures.delivery} />}
        </div>
        <div className="lg:col-start-1 lg:row-start-1">
          <AnswerList
            figures={figures}
            practiceMode={session.practiceMode}
            sessionId={session.id}
          />
        </div>
      </div>

      <SessionNotesCard
        sessionId={session.id}
        notes={session.notes}
        onSaved={(notes) => patchSession({ notes })}
      />
      <SessionUsageNote sessionId={session.id} />
    </PageContainer>
  );
}
