"use client";

import { Pin } from "lucide-react";
import Link from "next/link";

import { formatScore } from "@/modules/assessment/domain/score-display";
import { ROUND_TYPE_LABELS } from "@/modules/rounds/domain/interview-rounds";
import { sessionRoundType } from "@/modules/sessions/domain/session-launch-meta";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import { Figure } from "@/shared/components/figure";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { Badge } from "@/shared/components/ui/badge";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { formatRelativeDate } from "@/shared/lib/format";
import { ROW_ENTER, ROW_EXIT, staggerDelay } from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

import { PracticeModeLabel } from "./practice-mode-label";
import {
  type SessionActions,
  SessionActionsMenu,
} from "./session-actions-menu";
import { sessionHref } from "./session-href";
import type { InterviewSessionSummary } from "../domain/session-summary";

/**
 * The column template, shared with the list's heading row so the headings sit
 * over their columns.
 */
export const SESSION_GRID =
  "grid grid-cols-1 items-center gap-3 pr-12 pl-10 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4 sm:pr-14 sm:pl-12 md:grid-cols-[minmax(0,1fr)_6rem_8rem_6.5rem]";

/** Tags shown on a row before the rest collapse into "+N". */
const VISIBLE_TAGS = 3;

/** An interview's score, or why it has none. */
export function SessionScore({
  session,
  compact = false,
}: {
  session: InterviewSessionSummary;
  /** The number alone, for the meta line on a phone. */
  compact?: boolean;
}) {
  if (session.status === "in_progress") {
    return <Badge variant="warning">Not finished</Badge>;
  }
  if (session.averageScore === null) {
    return session.status === "abandoned" ? (
      <Badge variant="outline">Finished early</Badge>
    ) : (
      <span className="text-sm text-muted-foreground/70">—</span>
    );
  }
  if (compact) {
    return (
      <span className="font-semibold text-foreground tabular-nums">
        {formatScore(session.averageScore)}
        <span className="sr-only"> out of 5</span>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col items-end">
      <Figure as="span" size="lg">
        {formatScore(session.averageScore)}
      </Figure>
      {session.status === "abandoned" && (
        <span className="mt-1 text-xs text-muted-foreground">
          Finished early
        </span>
      )}
    </span>
  );
}

/** One session in the list. */
export function SessionRow({
  session,
  index,
  exiting,
  selected,
  onToggleSelect,
  ...actions
}: SessionActions & {
  session: InterviewSessionSummary;
  index: number;
  exiting: boolean;
  selected: boolean;
  onToggleSelect: () => void;
}) {
  const title = displayTitle(session);
  const tags = session.tags ?? [];
  const date = formatRelativeDate(session.createdAt);

  return (
    // The checkbox and the menu sit over the link, not in it: controls nested in
    // an anchor are invalid.
    <li
      className={cn("group relative", exiting ? ROW_EXIT : ROW_ENTER)}
      style={exiting ? undefined : staggerDelay(index)}
    >
      <Checkbox
        checked={selected}
        onCheckedChange={onToggleSelect}
        aria-label={`Select ${title}`}
        className="absolute top-1/2 left-4 z-10 -translate-y-1/2 cursor-pointer bg-card sm:left-5"
      />

      <Link
        href={sessionHref(session)}
        className={cn(
          SESSION_GRID,
          "py-3.5 transition-colors duration-150 group-last:rounded-b-xl",
          selected ? "bg-primary-subtle" : "hover:bg-muted/50",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <InitialsAvatar name={session.personaName} size="sm" />
          <div className="min-w-0">
            <p className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
              {session.pinned && (
                <Pin
                  className="size-3.5 shrink-0 fill-current text-primary"
                  aria-label="Pinned"
                />
              )}
              <span className="truncate" title={title}>
                {title}
              </span>
            </p>
            <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              {/* On a phone there are no columns for the score and the date. */}
              <span className="sm:hidden">
                <SessionScore session={session} compact />
              </span>
              <span className="truncate">
                {ROUND_TYPE_LABELS[sessionRoundType(session)]}
                <span className="hidden md:inline">
                  {" "}
                  with {session.personaName}
                </span>
                <span className="md:hidden">, {date.toLowerCase()}</span>
              </span>
              {tags.slice(0, VISIBLE_TAGS).map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="h-6 bg-muted/50 font-normal text-muted-foreground"
                >
                  {tag}
                </Badge>
              ))}
              {tags.length > VISIBLE_TAGS && (
                <span className="text-xs text-muted-foreground">
                  +{tags.length - VISIBLE_TAGS}
                </span>
              )}
            </div>
          </div>
        </div>

        <PracticeModeLabel
          mode={session.practiceMode}
          className="hidden gap-1.5 text-sm text-muted-foreground md:flex"
          iconClassName="text-muted-foreground/70"
        />
        <span className="hidden text-sm text-muted-foreground md:block">
          {date}
        </span>
        <span className="hidden justify-end sm:flex">
          <SessionScore session={session} />
        </span>
      </Link>

      <div className="absolute top-1/2 right-3 -translate-y-1/2">
        <SessionActionsMenu
          title={title}
          pinned={Boolean(session.pinned)}
          archived={Boolean(session.archivedAt)}
          {...actions}
        />
      </div>
    </li>
  );
}
