import type { PracticeMode } from "./practice-mode";
import {
  defaultAnswerFormat,
  ROUND_TYPE_SPECS,
  supportsCodeEditor,
} from "./round-types";

export const ROUND_TYPES = [
  "behavioral",
  "technical_swe",
  "system_design",
  "cs_fundamentals",
  "screening",
  "hr",
] as const;

export type InterviewRoundType = (typeof ROUND_TYPES)[number];

export type AnswerFormat = "prose" | "code";

export interface InterviewRoundConfig {
  id: string;
  title: string;
  type: InterviewRoundType;
  durationMinutes: number;
  practiceMode: PracticeMode;
  focus: string;
  /** See `resolveAnswerFormat` for the default. */
  answerFormat?: AnswerFormat;
  /** The persona library entry that runs this round. */
  personaLibraryId?: string;
}

/**
 * The round type decides whether an editor is available; voice rounds open
 * without it.
 */
export function resolveAnswerFormat(
  round:
    | Pick<InterviewRoundConfig, "type" | "practiceMode" | "answerFormat">
    | undefined,
): AnswerFormat {
  if (!round || !supportsCodeEditor(round.type)) return "prose";
  if (round.answerFormat) return round.answerFormat;
  if (round.practiceMode === "voice") return "prose";
  return defaultAnswerFormat(round.type);
}

export interface InterviewLoopConfig {
  enabled: boolean;
  templateId: string;
  breakMinutes: number;
  currentRoundIndex: number;
  rounds: InterviewRoundConfig[];
}

export const ROUND_TYPE_LABELS: Record<InterviewRoundType, string> =
  Object.fromEntries(
    ROUND_TYPES.map((type) => [type, ROUND_TYPE_SPECS[type].label]),
  ) as Record<InterviewRoundType, string>;

export const ROUND_RUBRIC_LABELS: Record<InterviewRoundType, string> =
  Object.fromEntries(
    ROUND_TYPES.map((type) => [type, ROUND_TYPE_SPECS[type].rubric]),
  ) as Record<InterviewRoundType, string>;

/** Placeholder focus texts; see `isUneditedFocus`. */
const BLANK_ROUND_FOCUS = "What you want this round to focus on.";
const MISSING_ROUND_FOCUS = "Practice this interview round.";

export const SINGLE_ROUND: InterviewRoundConfig = {
  id: "single-behavioral",
  title: "Practice round",
  type: "behavioral",
  durationMinutes: 15,
  practiceMode: "voice",
  focus: "A focused interview practice round using the selected scenario.",
};

const CUSTOM_LOOP_ROUNDS: InterviewRoundConfig[] = [
  {
    id: "round-1",
    title: "Screening / intro",
    type: "screening",
    durationMinutes: 15,
    practiceMode: "text",
    focus: "Background, motivation, and role fit.",
  },
  {
    id: "round-2",
    title: "Behavioral",
    type: "behavioral",
    durationMinutes: 20,
    practiceMode: "text",
    focus: "STAR stories, ownership, conflict, and ambiguity.",
  },
];

export function createDefaultInterviewLoop(
  practiceMode: PracticeMode = "voice",
): InterviewLoopConfig {
  return {
    enabled: false,
    templateId: "single",
    breakMinutes: 5,
    currentRoundIndex: 0,
    rounds: [{ ...SINGLE_ROUND, practiceMode }],
  };
}

export function createLoopFromTemplate(
  templateId: string,
  practiceMode: PracticeMode,
): InterviewLoopConfig {
  const isCustom = templateId === "custom";
  const id = isCustom ? "custom" : "single";
  return {
    enabled: isCustom,
    templateId: id,
    breakMinutes: 5,
    currentRoundIndex: 0,
    rounds: (isCustom ? CUSTOM_LOOP_ROUNDS : [SINGLE_ROUND]).map(
      (round, index) => ({
        ...round,
        id: `${id}-round-${index + 1}-${Math.random().toString(36).slice(2, 7)}`,
        practiceMode,
      }),
    ),
  };
}

function createBlankRound(
  index: number,
  practiceMode: PracticeMode,
): InterviewRoundConfig {
  return {
    id: `round-${Date.now().toString(36)}-${index}`,
    title: `Round ${index + 1}`,
    type: "behavioral",
    durationMinutes: 15,
    practiceMode,
    focus: BLANK_ROUND_FOCUS,
  };
}

export function appendRoundToLoop(
  loop: InterviewLoopConfig,
  practiceMode: PracticeMode,
): InterviewLoopConfig {
  const nextRounds = [
    ...loop.rounds,
    createBlankRound(loop.rounds.length, practiceMode),
  ];
  return {
    ...loop,
    enabled: nextRounds.length > 1,
    templateId: "custom",
    rounds: nextRounds,
  };
}

export function removeRoundFromLoop(
  loop: InterviewLoopConfig,
  index: number,
): InterviewLoopConfig {
  if (loop.rounds.length <= 1) return loop;
  const nextRounds = loop.rounds.filter((_, idx) => idx !== index);
  return {
    ...loop,
    enabled: nextRounds.length > 1,
    templateId: nextRounds.length > 1 ? "custom" : "single",
    currentRoundIndex: Math.min(loop.currentRoundIndex, nextRounds.length - 1),
    rounds: nextRounds,
  };
}

export function suggestLoopFromJobDescription(
  text: string,
  practiceMode: PracticeMode,
): InterviewLoopConfig {
  const lower = text.toLowerCase();
  const rounds: InterviewRoundConfig[] = [];
  const push = (round: Omit<InterviewRoundConfig, "id" | "practiceMode">) =>
    rounds.push({
      ...round,
      id: `suggested-${rounds.length + 1}-${Math.random().toString(36).slice(2, 6)}`,
      practiceMode,
    });

  push({
    title: "Recruiter screen",
    type: "screening",
    durationMinutes: 15,
    focus: "Background, motivation, and role fit.",
  });

  const isSwe =
    lower.includes("software engineer") ||
    lower.includes("backend") ||
    lower.includes("frontend") ||
    lower.includes("full stack") ||
    lower.includes("developer");
  if (isSwe) {
    push({
      title: "Technical 1",
      type: "technical_swe",
      durationMinutes: 25,
      focus: "Algorithmic problem solving and communication.",
    });
    push({
      title: "System design",
      type: "system_design",
      durationMinutes: 30,
      focus: "Requirements, architecture, and tradeoffs.",
    });
  }

  push({
    title: "Behavioral",
    type: "behavioral",
    durationMinutes: 20,
    focus: "Leadership, conflict, ownership, and STAR structure.",
  });

  return {
    enabled: rounds.length > 1,
    templateId: "custom",
    breakMinutes: 5,
    currentRoundIndex: 0,
    rounds,
  };
}

export function normalizeInterviewLoop(
  input: Partial<InterviewLoopConfig> | undefined,
  practiceMode: PracticeMode,
): InterviewLoopConfig {
  const defaults = createDefaultInterviewLoop(practiceMode);
  const rounds =
    Array.isArray(input?.rounds) && input.rounds.length > 0
      ? input.rounds.map((round, index) => ({
          id: typeof round.id === "string" ? round.id : `round-${index + 1}`,
          title:
            typeof round.title === "string" && round.title.trim()
              ? round.title
              : `Round ${index + 1}`,
          type: isRoundType(round.type) ? round.type : "behavioral",
          durationMinutes:
            typeof round.durationMinutes === "number"
              ? Math.max(5, Math.min(90, round.durationMinutes))
              : 15,
          practiceMode:
            round.practiceMode === "voice" || round.practiceMode === "text"
              ? round.practiceMode
              : practiceMode,
          focus:
            typeof round.focus === "string" && round.focus.trim()
              ? round.focus
              : MISSING_ROUND_FOCUS,
          answerFormat:
            round.answerFormat === "code" || round.answerFormat === "prose"
              ? round.answerFormat
              : undefined,
          personaLibraryId:
            typeof round.personaLibraryId === "string" && round.personaLibraryId
              ? round.personaLibraryId
              : undefined,
        }))
      : defaults.rounds.map((round) => ({ ...round, practiceMode }));

  return {
    enabled: Boolean(input?.enabled) && rounds.length > 1,
    templateId:
      typeof input?.templateId === "string" ? input.templateId : "single",
    breakMinutes:
      typeof input?.breakMinutes === "number"
        ? Math.max(0, Math.min(30, input.breakMinutes))
        : defaults.breakMinutes,
    currentRoundIndex:
      typeof input?.currentRoundIndex === "number"
        ? Math.max(0, Math.min(rounds.length - 1, input.currentRoundIndex))
        : 0,
    rounds,
  };
}

export function getCurrentRound(
  loop: InterviewLoopConfig,
): InterviewRoundConfig {
  return loop.rounds[loop.currentRoundIndex] ?? loop.rounds[0] ?? SINGLE_ROUND;
}

export function getNextRoundLoop(
  loop: InterviewLoopConfig,
): InterviewLoopConfig | null {
  if (!loop.enabled) return null;
  const nextIndex = loop.currentRoundIndex + 1;
  if (nextIndex >= loop.rounds.length) return null;
  return {
    ...loop,
    currentRoundIndex: nextIndex,
  };
}

export function buildRoundScenarioTitle(
  baseTitle: string,
  loop: InterviewLoopConfig,
): string {
  if (!loop.enabled) return baseTitle;
  const round = getCurrentRound(loop);
  return `Round ${loop.currentRoundIndex + 1}/${loop.rounds.length}: ${round.title}`;
}

export function buildRoundScenarioDescription(
  baseDescription: string,
  loop: InterviewLoopConfig,
): string {
  const round = getCurrentRound(loop);
  const roundLine = loop.enabled
    ? `Interview loop round: ${round.title}.`
    : `Round: ${round.title}.`;

  return [
    baseDescription,
    "",
    roundLine,
    `Round type: ${ROUND_TYPE_LABELS[round.type]}.`,
    `Evaluation rubric: ${ROUND_RUBRIC_LABELS[round.type]}.`,
    `Round focus: ${round.focus}`,
  ].join("\n");
}

export function isRoundType(value: unknown): value is InterviewRoundType {
  return (
    typeof value === "string" &&
    (ROUND_TYPES as readonly string[]).includes(value)
  );
}

/**
 * Switches type, replacing the duration and focus unless the user edited them.
 */
export function applyRoundType(
  round: InterviewRoundConfig,
  nextType: InterviewRoundType,
): InterviewRoundConfig {
  const previous = ROUND_TYPE_SPECS[round.type].defaults;
  const next = ROUND_TYPE_SPECS[nextType].defaults;

  return {
    ...round,
    type: nextType,
    durationMinutes:
      round.durationMinutes === previous.durationMinutes
        ? next.durationMinutes
        : round.durationMinutes,
    focus: isUneditedFocus(round.focus, previous.focus)
      ? next.focus
      : round.focus,
    answerFormat: undefined,
  };
}

function isUneditedFocus(current: string, previousDefault: string): boolean {
  const generic = [
    previousDefault,
    BLANK_ROUND_FOCUS,
    MISSING_ROUND_FOCUS,
    SINGLE_ROUND.focus,
  ];
  return generic.some((value) => value.trim() === current.trim());
}
