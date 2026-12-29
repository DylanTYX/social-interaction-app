import type {
  InterviewRoundConfig,
  InterviewRoundType,
} from "@/modules/rounds/domain/interview-rounds";
import { supportsCodeEditor } from "@/modules/rounds/domain/round-types";

const MINUTES_PER_TURN = 2;

const CODING_MINUTES_PER_TURN = 5;

export function minutesPerTurn(type?: InterviewRoundType): number {
  return supportsCodeEditor(type) ? CODING_MINUTES_PER_TURN : MINUTES_PER_TURN;
}

const MIN_TURNS = 4;
const MAX_TURNS = 20;

/** For older sessions with no round configured. */
export const DEFAULT_TARGET_TURNS = 8;

export function targetTurnsForDuration(
  durationMinutes: number,
  type?: InterviewRoundType,
): number {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    return DEFAULT_TARGET_TURNS;
  }
  const raw = Math.round(durationMinutes / minutesPerTurn(type));
  return Math.min(MAX_TURNS, Math.max(MIN_TURNS, raw));
}

export function targetTurnsForRound(
  round:
    | (Pick<InterviewRoundConfig, "durationMinutes"> &
        Partial<Pick<InterviewRoundConfig, "type">>)
    | undefined,
): number {
  return round
    ? targetTurnsForDuration(round.durationMinutes, round.type)
    : DEFAULT_TARGET_TURNS;
}

export function isInterviewComplete(
  scoredTurns: number,
  targetTurns: number,
): boolean {
  return scoredTurns >= targetTurns;
}

/** "20 min · ~10 questions". */
export function describeRoundLength(
  durationMinutes: number,
  type?: InterviewRoundType,
): string {
  const turns = targetTurnsForDuration(durationMinutes, type);
  return `${durationMinutes} min · ~${turns} questions`;
}

export function suggestedBreakMinutes(durationMinutes: number): number {
  if (durationMinutes >= 45) return 10;
  if (durationMinutes >= 20) return 5;
  return 0;
}
