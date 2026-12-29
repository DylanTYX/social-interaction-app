import { describeDifficulty } from "@/modules/assessment/domain/interview-difficulty";
import {
  communicationDetail,
  durationDetail,
  predictionDetail,
  starDetail,
  technicalDetail,
} from "@/modules/assessment/domain/report-insights";
import { ScoreComparison } from "@/modules/reports/components/score-comparison";
import {
  type ReportFigures,
  type ReportSession,
  tenthsToPercent,
} from "@/modules/reports/domain/session-report";
import { Figure } from "@/shared/components/figure";
import { StatTile } from "@/shared/components/stat-tile";
import { Card, CardContent } from "@/shared/components/ui/card";
import { formatScore } from "@/shared/lib/format";

function formatDuration(minutes: number | null): string {
  if (minutes === null) return "—";
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = Math.round(minutes - hours * 60);
  return remaining === 0 ? `${hours} hr` : `${hours} hr ${remaining} min`;
}

/** The overall score with what qualifies it, over the three part scores. */
export function ScoreTiles({
  session,
  figures,
  predictedScore,
}: {
  session: ReportSession;
  figures: ReportFigures;
  /** Null when the candidate skipped the prediction. */
  predictedScore: number | null;
}) {
  const { overall, communication, rubric, technical, analyses, scoredAnswers } =
    figures;
  const difficulty = describeDifficulty(
    session.personaConfig?.strictness,
    session.personaConfig?.warmth,
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Card className="py-5 sm:col-span-3">
        <CardContent className="px-5">
          <p className="text-sm text-muted-foreground">Overall score</p>
          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <Figure size="5xl">{formatScore(overall)}</Figure>
              <ScoreComparison
                sessionId={session.id}
                currentScore={overall}
                currentStartedAt={session.startedAt}
              />
            </div>
            <div className="space-y-1.5 sm:max-w-md sm:border-l sm:border-border sm:pl-5">
              {predictedScore !== null && overall !== null && (
                <p className="text-sm font-medium text-foreground/80">
                  {predictionDetail(predictedScore, overall)}
                </p>
              )}
              {/* The rubric ignores the interviewer, but a gentler one asks
                  easier questions, so the score needs this beside it. */}
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium">{difficulty.label}.</span>{" "}
                {difficulty.note}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <StatTile
        label="Communication"
        value={formatScore(tenthsToPercent(communication))}
        caption={communicationDetail(communication, analyses)}
      />
      <StatTile
        label={technical ? "Technical rubric" : "STAR average"}
        value={formatScore(tenthsToPercent(rubric))}
        caption={technical ? technicalDetail(analyses) : starDetail(analyses)}
      />
      <StatTile
        label="Duration"
        value={formatDuration(session.durationMinutes)}
        caption={durationDetail(session.durationMinutes, scoredAnswers)}
      />
    </div>
  );
}
