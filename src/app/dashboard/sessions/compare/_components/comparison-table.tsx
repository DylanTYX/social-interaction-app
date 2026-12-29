import {
  type ReportFigures,
  type ReportSession,
  tenthsToPercent,
} from "@/modules/reports/domain/session-report";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { cn } from "@/shared/lib/utils";

export interface ComparedSession {
  session: ReportSession;
  figures: ReportFigures;
}

interface Measure {
  label: string;
  unit: string;
  read: (entry: ComparedSession) => number | null;
  lowerIsBetter?: boolean;
}

function formatValue(value: number | null, unit: string): string {
  return value === null ? "—" : `${Math.round(value)}${unit}`;
}

function Change({
  from,
  to,
  unit,
  lowerIsBetter = false,
}: {
  from: number | null;
  to: number | null;
  unit: string;
  lowerIsBetter?: boolean;
}) {
  if (from === null || to === null) {
    return <span className="text-muted-foreground/70">—</span>;
  }
  const difference = Math.round(to - from);
  if (difference === 0) {
    return <span className="text-muted-foreground">no change</span>;
  }
  const better = lowerIsBetter ? difference < 0 : difference > 0;
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        better ? "text-success-emphasis" : "text-warning-emphasis",
      )}
    >
      {difference > 0 ? "+" : ""}
      {difference}
      {unit}
    </span>
  );
}

const CELL = "py-2.5 pr-4 pl-0";
const HEAD = cn("h-auto py-2 pr-4 pl-0", PANEL_LABEL);

/** Every measure of both sessions, and how it moved. */
export function ComparisonTable({
  first,
  second,
}: {
  first: ComparedSession;
  second: ComparedSession;
}) {
  const bothTechnical = first.figures.technical && second.figures.technical;
  const measures: Measure[] = [
    { label: "Overall score", unit: "%", read: (e) => e.figures.overall },
    {
      label: "Communication",
      unit: "%",
      read: (e) => tenthsToPercent(e.figures.communication),
    },
    {
      label: bothTechnical ? "Technical rubric" : "STAR average",
      unit: "%",
      read: (e) => tenthsToPercent(e.figures.rubric),
    },
    { label: "Scored answers", unit: "", read: (e) => e.figures.scoredAnswers },
    {
      label: "Duration",
      unit: " min",
      read: (e) => e.session.durationMinutes,
      lowerIsBetter: true,
    },
  ];

  return (
    <SectionCard
      title="At a glance"
      description={
        first.figures.technical !== second.figures.technical &&
        "These rounds were scored on different rubrics, so the rubric row compares different things."
      }
    >
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={HEAD}>Measure</TableHead>
            <TableHead className={HEAD}>First</TableHead>
            <TableHead className={HEAD}>Second</TableHead>
            <TableHead className={cn(HEAD, "pr-0")}>Change</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {measures.map(({ label, unit, read, lowerIsBetter }) => {
            const from = read(first);
            const to = read(second);
            return (
              <TableRow key={label} className="hover:bg-transparent">
                <TableCell className={cn(CELL, "text-foreground/80")}>
                  {label}
                </TableCell>
                <TableCell className={cn(CELL, "tabular-nums")}>
                  {formatValue(from, unit)}
                </TableCell>
                <TableCell className={cn(CELL, "tabular-nums")}>
                  {formatValue(to, unit)}
                </TableCell>
                <TableCell className={cn(CELL, "pr-0")}>
                  <Change
                    from={from}
                    to={to}
                    unit={unit}
                    lowerIsBetter={lowerIsBetter}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </SectionCard>
  );
}
