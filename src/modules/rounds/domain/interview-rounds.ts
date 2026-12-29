import type { PracticeMode } from "./practice-mode";
import { minutesPerQuestion, questionsForRound } from "./round-length";
import { isTechnicalRound, ROUND_TYPE_SPECS } from "./round-types";

export const ROUND_TYPES = [
  "behavioral",
  "technical_swe",
  "system_design",
  "cs_fundamentals",
  "screening",
  "hr",
] as const;

export type InterviewRoundType = (typeof ROUND_TYPES)[number];

export interface InterviewRoundConfig {
  id: string;
  title: string;
  type: InterviewRoundType;
  durationMinutes: number;
  practiceMode: PracticeMode;
  focus: string;
  /** The persona library entry that runs this round. */
  personaLibraryId?: string;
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

/** The label inside a sentence: "behavioural", but still "HR" and "CS". */
export function roundTypeInText(type: InterviewRoundType): string {
  const label = ROUND_TYPE_LABELS[type];
  return /^[A-Z]{2}/.test(label)
    ? label
    : label.charAt(0).toLowerCase() + label.slice(1);
}

/** What an older session's unnamed round is told to focus on. */
const MISSING_ROUND_FOCUS = "What matters most for this role.";

const DEFAULT_DURATION_MINUTES = 15;

const newId = () => `round-${Math.random().toString(36).slice(2, 10)}`;

function createRound(
  type: InterviewRoundType,
  practiceMode: PracticeMode,
): InterviewRoundConfig {
  return {
    id: newId(),
    title: ROUND_TYPE_LABELS[type],
    type,
    durationMinutes: DEFAULT_DURATION_MINUTES,
    practiceMode,
    focus: ROUND_TYPE_SPECS[type].defaults.focus,
  };
}

export function createDefaultInterviewLoop(
  practiceMode: PracticeMode = "voice",
): InterviewLoopConfig {
  return {
    enabled: false,
    templateId: "single",
    breakMinutes: 5,
    currentRoundIndex: 0,
    // A fixed id, because the server and the browser both render this.
    rounds: [{ ...createRound("behavioral", practiceMode), id: "single" }],
  };
}

/** Another round of the same length. */
export function appendRoundToLoop(
  loop: InterviewLoopConfig,
  type: InterviewRoundType,
): InterviewLoopConfig {
  const last = loop.rounds[loop.rounds.length - 1];
  const rounds = [
    ...loop.rounds,
    changeRoundType({ ...last, id: newId() }, type),
  ];
  return {
    ...loop,
    enabled: rounds.length > 1,
    templateId: "custom",
    rounds,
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

const SOFTWARE_ROLE =
  /\b(software|developer|programmer|swe|full[- ]?stack|back[- ]?end|front[- ]?end|devops)\b/i;

const SOFTWARE_DAY: InterviewRoundType[] = [
  "screening",
  "technical_swe",
  "system_design",
  "behavioral",
];
const GENERAL_DAY: InterviewRoundType[] = ["screening", "behavioral", "hr"];

/** The rounds a day of interviews for this role usually has. */
export function createFullDay(
  current: InterviewRoundConfig,
  /** The role, and the job description if there is one. */
  roleText: string,
): InterviewLoopConfig {
  const isSoftware =
    isTechnicalRound(current.type) || SOFTWARE_ROLE.test(roleText);
  return {
    enabled: true,
    templateId: "custom",
    breakMinutes: 5,
    currentRoundIndex: 0,
    rounds: (isSoftware ? SOFTWARE_DAY : GENERAL_DAY).map((type) =>
      changeRoundType({ ...current, id: newId() }, type),
    ),
  };
}

/** Back to one interview, keeping the first round's length. */
export function createSingleRound(
  loop: InterviewLoopConfig,
  type: InterviewRoundType = "behavioral",
): InterviewLoopConfig {
  return {
    ...loop,
    enabled: false,
    templateId: "single",
    currentRoundIndex: 0,
    rounds: [
      { ...changeRoundType(loop.rounds[0], type), personaLibraryId: undefined },
    ],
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
              : DEFAULT_DURATION_MINUTES,
          practiceMode:
            round.practiceMode === "voice" || round.practiceMode === "text"
              ? round.practiceMode
              : practiceMode,
          focus:
            typeof round.focus === "string" && round.focus.trim()
              ? round.focus
              : MISSING_ROUND_FOCUS,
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
  return (
    loop.rounds[loop.currentRoundIndex] ??
    loop.rounds[0] ??
    createRound("behavioral", "text")
  );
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
    `Round focus: ${round.focus}`,
  ].join("\n");
}

export function isRoundType(value: unknown): value is InterviewRoundType {
  return (
    typeof value === "string" &&
    (ROUND_TYPES as readonly string[]).includes(value)
  );
}

/** A round of another type, for the same number of questions. */
export function changeRoundType(
  round: InterviewRoundConfig,
  type: InterviewRoundType,
): InterviewRoundConfig {
  return {
    ...round,
    type,
    title: ROUND_TYPE_LABELS[type],
    focus: ROUND_TYPE_SPECS[type].defaults.focus,
    durationMinutes: questionsForRound(round) * minutesPerQuestion(type),
  };
}
