"use client";

import { use } from "react";

import { parseCoverage } from "@/modules/assessment/domain/competencies";
import { CompetencyCoverageCard } from "@/modules/reports/components/competency-coverage-card";
import { InterviewerCard } from "@/modules/reports/components/interviewer-card";
import { ReportLoadError } from "@/modules/reports/components/report-load-error";
import { ScoreReveal } from "@/modules/reports/components/score-reveal";
import { SessionNotesCard } from "@/modules/reports/components/session-notes-card";
import { readReportFigures } from "@/modules/reports/domain/session-report";
import {
  readCompetencyCoverage,
  readLaunchMeta,
  readLoopProgress,
} from "@/modules/sessions/domain/session-launch-meta";
import { PageContainer } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CONTENT_ENTER } from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

import { DimensionProfileCard } from "./_components/dimension-profile-card";
import { LoopRoundCard } from "./_components/loop-round-card";
import { ReportHeader } from "./_components/report-header";
import { ScoreTiles } from "./_components/score-tiles";
import { TranscriptCard } from "./_components/transcript-card";
import { useSessionReport } from "./_hooks/use-session-report";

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
          title="Couldn't load that session"
          description={error}
        />
      </PageContainer>
    );
  }

  if (!report) {
    return (
      <PageContainer>
        <Skeleton className="h-9 w-72 max-w-full rounded-md" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </PageContainer>
    );
  }

  const { session, messages, turnAnalyses, jobDescription } = report;
  const figures = readReportFigures(report);
  const loop = readLaunchMeta(session)?.interviewLoop;

  return (
    <PageContainer className={CONTENT_ENTER}>
      <ReportHeader
        session={session}
        jobDescription={jobDescription}
        scoredAnswers={figures.scoredAnswers}
        onSessionChange={patchSession}
      />

      <ScoreReveal sessionId={session.id} actualScore={figures.overall}>
        {(prediction, justRevealed) => (
          <div
            className={cn(
              "space-y-6",
              justRevealed &&
                "animate-in fade-in-0 slide-in-from-bottom-2 duration-500 ease-soft",
            )}
          >
            <ScoreTiles
              session={session}
              figures={figures}
              predictedScore={
                prediction?.kind === "guessed" ? prediction.guess : null
              }
            />
            <DimensionProfileCard figures={figures} />
            <InterviewerCard
              personaName={session.personaName}
              personaConfig={session.personaConfig}
              strategies={turnAnalyses.map((entry) => entry.strategy)}
            />
          </div>
        )}
      </ScoreReveal>

      {loop?.enabled && (
        <LoopRoundCard
          sessionId={session.id}
          loop={loop}
          loopId={readLoopProgress(session)?.loopId ?? null}
        />
      )}

      <CompetencyCoverageCard
        coverage={parseCoverage(readCompetencyCoverage(session))}
      />

      {session.summary && (
        <SectionCard
          title="Session summary"
          description="Auto-generated rolling summary used during the interview."
        >
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">
            {session.summary}
          </p>
        </SectionCard>
      )}

      <TranscriptCard
        session={session}
        messages={messages}
        turnAnalyses={turnAnalyses}
        roundType={figures.round?.type}
      />

      <SessionNotesCard
        sessionId={session.id}
        notes={session.notes}
        onSaved={(notes) => patchSession({ notes })}
      />
    </PageContainer>
  );
}
