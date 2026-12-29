import type {
  ReportFigures,
  ReportSession,
} from "@/modules/reports/domain/session-report";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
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
  key: string;
  label: string;
  /** Out of 5. */
  read: (entry: ComparedSession) => number | null;
  /** Whether a higher mark in one interview means anything in the other. */
  comparable: boolean;
}

/**
 * The overall mark and the parts behind it. Two types of interview are marked
 * on different things, so then only the parts they share are listed and the
 * overall marks are not compared.
 */
function measuresFor(
  entries: readonly ComparedSession[],
  sameType: boolean,
): Measure[] {
  const parts = new Map(
    entries.flatMap(({ figures }) =>
      figures.criteria.map(({ key, label }) => [key, label] as const),
    ),
  );
  // By label too: two rubrics can use one key for different things.
  const isShared = (key: string, label: string) =>
    entries.every(({ figures }) =>
      figures.criteria.some(
        (criterion) => criterion.key === key && criterion.label === label,
      ),
    );
  return [
    {
      key: "overall",
      label: "Overall",
      read: ({ figures: { overall } }) =>
        overall === null ? null : overall / 20,
      comparable: sameType,
    },
    ...[...parts]
      .filter(([key, label]) => sameType || isShared(key, label))
      .map(([key, label]) => ({
        key,
        label,
        read: ({ figures }: ComparedSession) =>
          figures.criteria.find((criterion) => criterion.key === key)
            ?.average ?? null,
        comparable: true,
      })),
  ];
}

function Change({ from, to }: { from: number | null; to: number | null }) {
  if (from === null || to === null) {
    return <span className="text-muted-foreground">—</span>;
  }
  // From the rounded marks, so it agrees with what is shown beside it.
  const difference = (Math.round(to * 10) - Math.round(from * 10)) / 10;
  if (difference === 0) {
    return <span className="text-muted-foreground">Same</span>;
  }
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        difference > 0 ? "text-success-emphasis" : "text-warning-emphasis",
      )}
    >
      {difference > 0 ? "+" : "−"}
      {Math.abs(difference).toFixed(1)}
    </span>
  );
}

const CELL = "py-2.5 pr-4 pl-0";
const HEAD = cn("h-auto py-2 pr-4 pl-0", PANEL_LABEL);

/** Every mark of both interviews, and how it moved. */
export function ComparisonTable({
  first,
  second,
}: {
  first: ComparedSession;
  second: ComparedSession;
}) {
  const sameType = first.figures.roundType === second.figures.roundType;
  const measures = measuresFor([first, second], sameType);
  // The overall marks alone would only repeat the cards below.
  if (!measures.some(({ comparable }) => comparable)) {
    return (
      <Alert role="note">
        <AlertDescription>
          These were different types of interview, marked on different things,
          so their scores cannot be compared. Choose two of the same type to see
          what changed.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <SectionCard
      title="Marks out of 5"
      description={
        !sameType &&
        "These were different types of interview, marked on different things. Only the parts they share are compared."
      }
    >
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={HEAD}>Part</TableHead>
            <TableHead className={HEAD}>First</TableHead>
            <TableHead className={HEAD}>Second</TableHead>
            <TableHead className={cn(HEAD, "pr-0")}>Change</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {measures.map((measure) => {
            const { key, label, read, comparable } = measure;
            const from = read(first);
            const to = read(second);
            return (
              <TableRow key={key} className="hover:bg-transparent">
                <TableCell className={cn(CELL, "whitespace-normal")}>
                  {label}
                </TableCell>
                <TableCell className={cn(CELL, "tabular-nums")}>
                  {from?.toFixed(1) ?? "—"}
                </TableCell>
                <TableCell className={cn(CELL, "tabular-nums")}>
                  {to?.toFixed(1) ?? "—"}
                </TableCell>
                <TableCell className={cn(CELL, "pr-0")}>
                  {comparable ? (
                    <Change from={from} to={to} />
                  ) : (
                    <span className="text-muted-foreground">Not compared</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </SectionCard>
  );
}
