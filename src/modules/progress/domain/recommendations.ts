import {
  type InterviewRoundType,
  roundTypeInText,
} from "@/modules/rounds/domain/interview-rounds";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

import type { RoundBreakdown } from "./progress-insights";

export interface Recommendation {
  kind: "first" | "resume" | "weakest" | "speak" | "return" | "next";
  title: string;
  reason: string;
  /** Null for "resume", which goes back to the session itself. */
  href: string | null;
}

const SETUP_HREF = "/simulate/setup";

/** A break this long is worth mentioning. */
const DAYS_AWAY_TO_MENTION = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

function setupFor(type: InterviewRoundType): string {
  return `${SETUP_HREF}?type=${type}`;
}

/** The one thing to do next. Expects sessions newest first. */
export function recommendNext(
  sessions: readonly InterviewSessionSummary[],
  breakdowns: readonly RoundBreakdown[],
  now: Date = new Date(),
): Recommendation {
  const [latest] = sessions;
  if (!latest) {
    return {
      kind: "first",
      title: "Try your first practice interview",
      reason:
        "Four questions, about ten minutes. Afterwards you see what worked and the one thing to change.",
      href: SETUP_HREF,
    };
  }

  const unfinished = sessions.find(({ status }) => status === "in_progress");
  if (unfinished) {
    return {
      kind: "resume",
      title: "You have an interview to finish",
      reason: `${displayTitle(unfinished)}, with ${unfinished.personaName}.`,
      href: null,
    };
  }

  // Breakdowns come with the most answered round type first.
  const focus = breakdowns.find(({ weakest }) => weakest !== null);
  if (focus?.weakest) {
    const { label, advice } = focus.weakest;
    return {
      kind: "weakest",
      title: `Next time, ${advice}`,
      reason: `“${label}” is your lowest mark across your last ${focus.answers} ${roundTypeInText(focus.roundType)} answers.`,
      href: setupFor(focus.roundType),
    };
  }

  const daysAway = Math.floor(
    (now.getTime() - Date.parse(latest.createdAt)) / DAY_MS,
  );
  if (daysAway >= DAYS_AWAY_TO_MENTION) {
    return {
      kind: "return",
      title: "Ready to pick it up again?",
      reason: `Your last interview was ${daysAway} days ago. A short one is enough to get going.`,
      href: SETUP_HREF,
    };
  }

  if (sessions.every(({ practiceMode }) => practiceMode === "text")) {
    return {
      kind: "speak",
      title: "Try answering out loud",
      reason:
        "You have typed every answer so far. Most real interviews are spoken, so practise saying it.",
      href: `${SETUP_HREF}?mode=voice`,
    };
  }

  return {
    kind: "next",
    title: "Ready for another interview?",
    reason: "Your last setup is saved, so you can start in one click.",
    href: SETUP_HREF,
  };
}
