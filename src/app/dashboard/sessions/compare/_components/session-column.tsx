import Link from "next/link";

import {
  buildRadarAxes,
  DimensionRadar,
} from "@/modules/assessment/components/dimension-radar";
import {
  starDetail,
  technicalDetail,
} from "@/modules/assessment/domain/report-insights";
import {
  type ReportFigures,
  type ReportSession,
} from "@/modules/reports/domain/session-report";
import { PracticeModeLabel } from "@/modules/sessions/components/practice-mode-label";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import { Figure } from "@/shared/components/figure";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Badge } from "@/shared/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { formatScore } from "@/shared/lib/format";

/** One of the two sessions being compared. */
export function SessionColumn({
  label,
  session,
  figures: { technical, analyses, overall },
}: {
  label: string;
  session: ReportSession;
  figures: ReportFigures;
}) {
  const axes = buildRadarAxes(analyses, technical);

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
              iconClassName="h-3 w-3"
            />
          </Badge>
          <span>{session.personaName}</span>
          <span>·</span>
          <span>{new Date(session.startedAt).toLocaleDateString()}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Figure size="4xl">{formatScore(overall)}</Figure>
        <p className="text-sm text-muted-foreground">
          {technical ? technicalDetail(analyses) : starDetail(analyses)}
        </p>
        {axes && <DimensionRadar axes={axes} />}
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
