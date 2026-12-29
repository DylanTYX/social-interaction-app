import Link from "next/link";

import { formatScore } from "@/modules/assessment/domain/score-display";
import {
  type ReportFigures,
  type ReportSession,
} from "@/modules/reports/domain/session-report";
import { ROUND_TYPE_LABELS } from "@/modules/rounds/domain/interview-rounds";
import { PracticeModeLabel } from "@/modules/sessions/components/practice-mode-label";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import { Figure, FigureUnit } from "@/shared/components/figure";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Badge } from "@/shared/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

/** One of the two sessions being compared. */
export function SessionColumn({
  label,
  session,
  figures: { roundType, overall, focus, answers },
}: {
  label: string;
  session: ReportSession;
  figures: ReportFigures;
}) {
  return (
    <Card>
      <CardHeader>
        <p className={PANEL_LABEL}>{label}</p>
        <CardTitle className="text-lg [overflow-wrap:anywhere]">
          {displayTitle(session)}
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            <PracticeModeLabel
              mode={session.practiceMode}
              iconClassName="size-3"
            />
          </Badge>
          <span>
            {ROUND_TYPE_LABELS[roundType]} with {session.personaName}
          </span>
          <span>·</span>
          <span>{new Date(session.startedAt).toLocaleDateString()}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Figure size="4xl">
            {formatScore(overall)}
            <FigureUnit>out of 5</FigureUnit>
          </Figure>
          <p className="mt-2 text-sm text-muted-foreground">
            {answers.length} answer{answers.length === 1 ? "" : "s"}.
            {focus && ` Lowest: ${focus.criterion.label.toLowerCase()}.`}
          </p>
        </div>
        <Link
          href={`/simulate/report/${session.id}`}
          className="text-sm font-medium text-primary hover:underline"
        >
          Open full report →
        </Link>
      </CardContent>
    </Card>
  );
}
