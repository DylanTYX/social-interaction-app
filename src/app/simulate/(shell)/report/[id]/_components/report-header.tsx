"use client";

import { FileText, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";

import { updateInterviewSetup } from "@/modules/interview/domain/interview-setup";
import type {
  ReportSession,
  SessionReport,
} from "@/modules/reports/domain/session-report";
import {
  type InterviewRoundType,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { EditableTitle } from "@/modules/sessions/components/editable-title";
import { withoutDeletedAttachments } from "@/modules/sessions/domain/session-launch-meta";
import { Button } from "@/shared/components/ui/button";

import { ReportActionsMenu } from "./report-actions-menu";

function formatReportDate(iso: string): string {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  return new Date(time).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** The session's name, the facts about it, and what to do with the report. */
export function ReportHeader({
  session,
  jobDescription,
  roundType,
  questions,
  onSessionChange,
}: {
  session: ReportSession;
  jobDescription: SessionReport["jobDescription"];
  roundType: InterviewRoundType;
  /** How many were answered. */
  questions: number;
  onSessionChange: (patch: Partial<ReportSession>) => void;
}) {
  const router = useRouter();

  /** Fills the setup page with this interview's choices. */
  const handlePractiseAgain = () => {
    const launch = session.launchMeta;
    updateInterviewSetup({
      scenarioValue: session.scenarioValue,
      customScenarioBrief: launch?.customScenarioBrief ?? "",
      level: launch?.level,
      practiceMode: session.practiceMode,
      personaConfig: session.personaConfig,
      personaLibraryId: launch?.personaLibraryId,
      ...(launch?.interviewLoop ? { interviewLoop: launch.interviewLoop } : {}),
      ...(launch?.voiceConfig ? { voiceConfig: launch.voiceConfig } : {}),
      ...(launch ? withoutDeletedAttachments(launch, session) : {}),
    });
    router.push(`/simulate/setup?mode=${session.practiceMode}`);
  };

  const minutes = Math.round(session.durationMinutes ?? 0);
  const facts = [
    `${ROUND_TYPE_LABELS[roundType]} with ${session.personaName}`,
    `${questions} question${questions === 1 ? "" : "s"}`,
    minutes > 0 && `${minutes} minute${minutes === 1 ? "" : "s"}`,
    formatReportDate(session.startedAt),
  ].filter(Boolean);

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-2">
        <EditableTitle
          sessionId={session.id}
          title={session.title}
          generatedTitle={session.scenarioTitle ?? session.scenarioValue}
          onRenamed={(title) => onSessionChange({ title })}
        />
        <p className="text-muted-foreground">{facts.join(", ")}</p>
        {jobDescription && (
          <p
            className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground"
            title={jobDescription.title}
          >
            <FileText
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70"
              aria-hidden
            />
            <span className="truncate">
              {[jobDescription.roleTitle, jobDescription.company]
                .filter(Boolean)
                .join(" at ") || jobDescription.title}
            </span>
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 print:hidden">
        <Button variant="outline" onClick={handlePractiseAgain}>
          <RotateCcw />
          Practise again
        </Button>
        <ReportActionsMenu
          sessionId={session.id}
          pinned={session.pinned}
          onPinnedChange={(pinned) => onSessionChange({ pinned })}
        />
      </div>
    </header>
  );
}
