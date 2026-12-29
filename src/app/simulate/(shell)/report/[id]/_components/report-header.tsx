"use client";

import { FileText, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

import { updateInterviewSetup } from "@/modules/interview/domain/interview-setup";
import type {
  ReportSession,
  SessionReport,
} from "@/modules/reports/domain/session-report";
import { EditableTitle } from "@/modules/sessions/components/editable-title";
import { PracticeModeLabel } from "@/modules/sessions/components/practice-mode-label";
import { withoutDeletedAttachments } from "@/modules/sessions/domain/session-launch-meta";
import { useTokenUsage } from "@/modules/usage/hooks/use-token-usage";
import { Button } from "@/shared/components/ui/button";
import { formatTokens, formatUsd } from "@/shared/lib/format";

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

/** One line of facts, separated by dots. */
function Facts({ items }: { items: ReactNode[] }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground [&>span]:whitespace-nowrap">
      {items.map((item, index) => (
        <Fragment key={index}>
          {index > 0 && <span aria-hidden>·</span>}
          <span>{item}</span>
        </Fragment>
      ))}
    </p>
  );
}

/** The session's name, the facts about it, and what to do with the report. */
export function ReportHeader({
  session,
  jobDescription,
  scoredAnswers,
  onSessionChange,
}: {
  session: ReportSession;
  jobDescription: SessionReport["jobDescription"];
  scoredAnswers: number;
  onSessionChange: (patch: Partial<ReportSession>) => void;
}) {
  const router = useRouter();
  const { usage } = useTokenUsage({ sessionId: session.id });

  /** Fills the setup page with this interview's choices. */
  const handlePractiseAgain = () => {
    const launch = session.launchMeta;
    updateInterviewSetup({
      scenarioValue: session.scenarioValue,
      customScenarioBrief: launch?.customScenarioBrief ?? "",
      practiceMode: session.practiceMode,
      personaConfig: session.personaConfig,
      personaLibraryId: launch?.personaLibraryId,
      ...(launch?.interviewLoop ? { interviewLoop: launch.interviewLoop } : {}),
      ...(launch?.voiceConfig ? { voiceConfig: launch.voiceConfig } : {}),
      ...(launch ? withoutDeletedAttachments(launch, session) : {}),
    });
    router.push(`/simulate/setup?mode=${session.practiceMode}`);
  };

  const facts: ReactNode[] = [
    <PracticeModeLabel key="mode" mode={session.practiceMode} />,
    session.personaName,
    `${scoredAnswers} scored answer${scoredAnswers === 1 ? "" : "s"}`,
    formatReportDate(session.startedAt),
  ];
  if (usage && usage.totalTokens > 0) {
    const cost =
      usage.costUsd === null ? "" : ` (about ${formatUsd(usage.costUsd)})`;
    facts.push(
      <span key="usage" className="tabular-nums">
        {formatTokens(usage.totalTokens)} tokens{cost}
      </span>,
    );
  }

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-2">
        <EditableTitle
          sessionId={session.id}
          title={session.title}
          generatedTitle={session.scenarioTitle ?? session.scenarioValue}
          onRenamed={(title) => onSessionChange({ title })}
        />
        <Facts items={facts} />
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
        <Button onClick={handlePractiseAgain}>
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
