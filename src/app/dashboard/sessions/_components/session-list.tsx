"use client";

import type { ReactNode } from "react";

import type { SessionSelection } from "@/app/dashboard/sessions/_hooks/use-session-selection";
import type { SessionActions } from "@/modules/sessions/components/session-actions-menu";
import {
  SESSION_GRID,
  SessionRow,
} from "@/modules/sessions/components/session-row";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { SessionListSkeleton } from "@/shared/components/page-skeletons";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { CONTENT_ENTER } from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

const FRAME = "rounded-xl border border-border bg-card shadow-soft";

/** The list's own frame, so nothing moves when the rows arrive. */
export function SessionListLoading() {
  return (
    <div className={FRAME}>
      <div className="h-11 border-b border-border" />
      <div className="p-2">
        <SessionListSkeleton />
      </div>
    </div>
  );
}

function ColumnHeadings() {
  return (
    <div className={cn(SESSION_GRID, "h-11")}>
      <span className={PANEL_LABEL}>Interview</span>
      <span className={cn(PANEL_LABEL, "hidden md:block")}>Mode</span>
      <span className={cn(PANEL_LABEL, "hidden md:block")}>Date</span>
      <span className={cn(PANEL_LABEL, "hidden text-right sm:block")}>
        Score
      </span>
    </div>
  );
}

/** One card holding the heading row, the sessions, and a footer. */
export function SessionList({
  sessions,
  selection,
  exitingId,
  refetching,
  bulkActions,
  actionsFor,
  footer,
}: {
  sessions: InterviewSessionSummary[];
  selection: SessionSelection;
  /** The row being animated out. */
  exitingId: string | null;
  /** New rows are on their way while these stay on screen. */
  refetching: boolean;
  /** Replaces the column headings while anything is selected. */
  bulkActions: ReactNode;
  actionsFor: (session: InterviewSessionSummary) => SessionActions;
  footer: ReactNode;
}) {
  const anySelected = selection.ids.length > 0;

  return (
    <div
      aria-busy={refetching}
      className={cn(
        FRAME,
        CONTENT_ENTER,
        refetching && "opacity-60 transition-opacity duration-150",
      )}
    >
      <div
        className={cn(
          "sticky top-0 z-20 rounded-t-xl border-b border-border transition-colors duration-150",
          anySelected ? "bg-primary-subtle" : "bg-card",
        )}
      >
        <Checkbox
          checked={
            selection.allShownSelected || (anySelected && "indeterminate")
          }
          onCheckedChange={selection.toggleAllShown}
          aria-label="Select all shown"
          className="absolute top-1/2 left-5 z-10 -translate-y-1/2 cursor-pointer bg-card"
        />
        {anySelected ? bulkActions : <ColumnHeadings />}
      </div>

      <ul className="divide-y divide-border">
        {sessions.map((session, index) => (
          <SessionRow
            key={session.id}
            session={session}
            index={index}
            exiting={exitingId === session.id}
            selected={selection.isSelected(session.id)}
            onToggleSelect={() => selection.toggle(session.id)}
            {...actionsFor(session)}
          />
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
        {footer}
      </div>
    </div>
  );
}
