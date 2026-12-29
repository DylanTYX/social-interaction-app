/**
 * A pause this long submits the answer. One value for every level and for
 * drills, so that how the app works never has to be learned twice.
 */
export const SILENCE_SUBMIT_MS = 6000;

/** A pause this long starts the visible countdown to submitting. */
export const SILENCE_WARN_AT_MS = 3000;

/** Silence this long before the first word makes the interviewer check in. */
const OPENING_SILENCE_PROMPT_MS = 10_000;

/** Silence this long before the first word shows the check-in countdown. */
const OPENING_SILENCE_WARN_AT_MS = 4_000;

type SilenceDecision =
  | { kind: "listening" }
  | {
      kind: "warning";
      msRemaining: number;
      deadlineAtMs: number;
      pending: "submit" | "prompt";
    }
  | { kind: "submit" }
  /** The candidate has not said anything yet, so the interviewer checks in. */
  | { kind: "prompt" };

export function decideSilence(input: {
  nowMs: number;
  /** Last time any speech was recognised, interim or final. */
  lastSpeechAtMs: number | null;
  hasSpoken: boolean;
  /** When the microphone opened for this turn. */
  turnStartedAtMs?: number | null;
  submitAfterMs?: number;
  warnAfterMs?: number;
  promptAfterMs?: number;
  promptWarnAfterMs?: number;
}): SilenceDecision {
  const submitAfter = input.submitAfterMs ?? SILENCE_SUBMIT_MS;
  const warnAfter = input.warnAfterMs ?? SILENCE_WARN_AT_MS;
  const promptAfter = input.promptAfterMs ?? OPENING_SILENCE_PROMPT_MS;
  const promptWarnAfter = input.promptWarnAfterMs ?? OPENING_SILENCE_WARN_AT_MS;

  if (!input.hasSpoken || input.lastSpeechAtMs === null) {
    if (input.turnStartedAtMs == null) return { kind: "listening" };

    const silentFor = input.nowMs - input.turnStartedAtMs;
    if (silentFor >= promptAfter) return { kind: "prompt" };
    if (silentFor >= promptWarnAfter) {
      return {
        kind: "warning",
        msRemaining: promptAfter - silentFor,
        deadlineAtMs: input.turnStartedAtMs + promptAfter,
        pending: "prompt",
      };
    }
    return { kind: "listening" };
  }

  const quietFor = input.nowMs - input.lastSpeechAtMs;

  if (quietFor >= submitAfter) {
    return { kind: "submit" };
  }

  if (quietFor >= warnAfter) {
    return {
      kind: "warning",
      msRemaining: submitAfter - quietFor,
      deadlineAtMs: input.lastSpeechAtMs + submitAfter,
      pending: "submit",
    };
  }

  return { kind: "listening" };
}
