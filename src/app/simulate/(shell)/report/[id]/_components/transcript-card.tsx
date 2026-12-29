import {
  toTurnFeedback,
  TurnScore,
} from "@/modules/assessment/components/turn-score";
import type {
  ReportMessage,
  ReportSession,
  ReportTurnAnalysis,
} from "@/modules/reports/domain/session-report";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { cn } from "@/shared/lib/utils";

import { TurnCoaching } from "./turn-coaching";

function formatTimestamp(iso: string): string {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? "" : new Date(time).toLocaleString();
}

function Bubble({
  speaker,
  content,
  own,
}: {
  speaker: string;
  content: string;
  own: boolean;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl rounded-xl border px-4 py-3 text-foreground",
        own
          ? "border-primary-border bg-primary-subtle"
          : "border-border bg-card",
      )}
    >
      <p className={PANEL_LABEL}>{speaker}</p>
      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">
        {content}
      </p>
    </div>
  );
}

/** Everything said, with each answer's score and coaching under it. */
export function TranscriptCard({
  session,
  messages,
  turnAnalyses,
  roundType,
}: {
  session: ReportSession;
  messages: ReportMessage[];
  turnAnalyses: ReportTurnAnalysis[];
  roundType: InterviewRoundType | undefined;
}) {
  const analysisByTurn = new Map(
    turnAnalyses.map((entry) => [entry.turnIndex, entry]),
  );
  const spoken = messages.filter((message) => message.role !== "system");
  const ended = session.endedAt ? ` → ${formatTimestamp(session.endedAt)}` : "";

  return (
    <SectionCard
      title="Transcript"
      description={`${messages.length} messages · ${formatTimestamp(session.startedAt)}${ended}`}
      contentClassName="space-y-4"
    >
      {messages.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No messages were recorded for this session.
        </p>
      )}
      {spoken.map((message, index) => {
        if (message.role !== "user") {
          return (
            <div key={message.id} className="flex flex-col items-start">
              <Bubble
                speaker={session.personaName}
                content={message.content}
                own={false}
              />
            </div>
          );
        }

        const question = spoken
          .slice(0, index)
          .findLast((earlier) => earlier.role !== "user")?.content;
        const scored = analysisByTurn.get(message.turnIndex);
        return (
          <div key={message.id} className="flex flex-col items-end">
            <Bubble speaker="You" content={message.content} own />
            {scored && (
              <TurnScore
                feedback={toTurnFeedback(scored.analysis, scored.overallScore)}
              />
            )}
            {question && (
              <TurnCoaching
                question={question}
                answer={message.content}
                roundType={roundType}
                practiceMode={session.practiceMode}
                sessionId={session.id}
                turnIndex={message.turnIndex}
              />
            )}
          </div>
        );
      })}
    </SectionCard>
  );
}
