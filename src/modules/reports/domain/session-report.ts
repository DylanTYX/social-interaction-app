import {
  averageCriteria,
  type CriterionAverage,
  type CriterionLevels,
  readCriteria,
} from "@/modules/assessment/domain/criteria";
import { sanitizeNotes } from "@/modules/assessment/domain/response-analyzer";
import { rubricFor } from "@/modules/assessment/domain/rubrics";
import {
  type LanguageNote,
  readLanguageNotes,
} from "@/modules/assessment/domain/signal-readings";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import {
  getCurrentRound,
  type InterviewRoundType,
} from "@/modules/rounds/domain/interview-rounds";
import {
  deliveryFigures,
  type DeliveryFigures,
  readDeliverySnapshots,
} from "@/modules/sessions/domain/delivery";
import {
  readLaunchMeta,
  type SessionLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";

/** The parts of `GET /api/sessions/[id]/report` the pages read. */
export interface SessionReport {
  session: ReportSession;
  messages: ReportMessage[];
  /** One row per scored answer. */
  turnAnalyses: ReportTurnAnalysis[];
  jobDescription: {
    title: string;
    roleTitle: string | null;
    company: string | null;
  } | null;
}

export interface ReportSession {
  id: string;
  title: string | null;
  practiceMode: "text" | "voice";
  scenarioTitle: string | null;
  scenarioValue: string;
  personaName: string;
  personaConfig: PersonaConfig;
  launchMeta: SessionLaunchMeta | null;
  jobDescriptionId: string | null;
  resumeId: string | null;
  averageScore: number | null;
  durationMinutes: number | null;
  metrics: Record<string, unknown> | null;
  startedAt: string;
  endedAt: string | null;
  pinned: boolean;
  notes: string | null;
}

export interface ReportMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  turnIndex: number;
}

export interface ReportTurnAnalysis {
  turnIndex: number;
  overallScore: number | null;
  analysis: Record<string, unknown> | null;
  /** The move the interviewer made after this answer. */
  strategy: string | null;
}

export interface ReportCriterion extends CriterionAverage {
  /** What answers at about this level look like. */
  description: string;
}

/** Openings of a request that has no question mark. */
const REQUEST =
  /^(tell|describe|walk|talk|take|give|explain|think|design|write|imagine|suppose|compare)\b/i;

/** The part of a message that asks something, without the pleasantries. */
export function askedPart(message: string): string {
  const sentences = message.trim().split(/(?<=[.!?])\s+/);
  const start = sentences.findIndex(
    (sentence) => sentence.endsWith("?") || REQUEST.test(sentence),
  );
  return start === -1 ? message.trim() : sentences.slice(start).join(" ");
}

/** One question and what was said to it. */
export interface ReportAnswer {
  turnIndex: number;
  question: string;
  answer: string;
  /** Null when the answer was too short to mark. */
  score: number | null;
  strengths: string[];
  gaps: string[];
  nextStep: string | null;
  languageNotes: LanguageNote[];
}

export interface ReportFocus {
  criterion: ReportCriterion;
  /** The analyzer's advice on the answer that did worst on it. */
  nextStep: string | null;
}

export interface ReportFigures {
  roundType: InterviewRoundType;
  scoredAnswers: number;
  /** From 0 to 100, or null when nothing was scored. */
  overall: number | null;
  /** In rubric order. */
  criteria: ReportCriterion[];
  /** The one thing to work on next. */
  focus: ReportFocus | null;
  answers: ReportAnswer[];
  /** Null when nothing was spoken. */
  delivery: DeliveryFigures | null;
}

function readNextStep(analysis: Record<string, unknown> | null): string | null {
  return sanitizeNotes([analysis?.nextStep])[0] ?? null;
}

function pairAnswers(
  messages: readonly ReportMessage[],
  turnAnalyses: readonly ReportTurnAnalysis[],
): ReportAnswer[] {
  const byTurn = new Map(turnAnalyses.map((row) => [row.turnIndex, row]));
  const spoken = messages.filter((message) => message.role !== "system");
  return spoken.flatMap((message, index) => {
    if (message.role !== "user") return [];
    const question = spoken
      .slice(0, index)
      .findLast((earlier) => earlier.role === "assistant");
    const scored = byTurn.get(message.turnIndex);
    const analysis = scored?.analysis ?? null;
    return [
      {
        turnIndex: message.turnIndex,
        question: question?.content ?? "",
        answer: message.content,
        score: scored?.overallScore ?? null,
        strengths: sanitizeNotes(analysis?.strengths),
        gaps: sanitizeNotes(analysis?.gaps),
        nextStep: readNextStep(analysis),
        languageNotes: readLanguageNotes(analysis),
      },
    ];
  });
}

/** Nothing is worth fixing once every part is about this good. */
const NOTHING_TO_FIX_FROM = 4.5;

function chooseFocus(
  criteria: readonly ReportCriterion[],
  marked: ReadonlyArray<{
    levels: CriterionLevels;
    analysis: Record<string, unknown> | null;
  }>,
): ReportFocus | null {
  if (criteria.length === 0) return null;
  // The first of equals wins: a rubric lists its most important part first.
  const criterion = criteria.reduce((a, b) => (b.average < a.average ? b : a));
  if (criterion.average >= NOTHING_TO_FIX_FROM) return null;

  const level = ({ levels }: { levels: CriterionLevels }) =>
    levels[criterion.key] ?? Infinity;
  const worst = marked.reduce((a, b) => (level(b) < level(a) ? b : a));
  return { criterion, nextStep: readNextStep(worst.analysis) };
}

/** What a report says about a session, worked out from what was stored. */
export function readReportFigures({
  session,
  messages,
  turnAnalyses,
}: Pick<
  SessionReport,
  "session" | "messages" | "turnAnalyses"
>): ReportFigures {
  // Not gated on the loop being enabled: a single round has a type too.
  const loop = readLaunchMeta(session)?.interviewLoop;
  const roundType = loop ? getCurrentRound(loop).type : "behavioral";
  const marked = turnAnalyses.map(({ analysis }) => ({
    analysis,
    levels: readCriteria(roundType, analysis),
  }));
  const rubric = rubricFor(roundType);
  const criteria = averageCriteria(
    roundType,
    marked.map(({ levels }) => levels),
  ).map((criterion) => ({
    ...criterion,
    description:
      rubric.find(({ key }) => key === criterion.key)?.anchors[
        Math.round(criterion.average) - 1
      ] ?? "",
  }));
  const spoken = readDeliverySnapshots(session.metrics);

  return {
    roundType,
    scoredAnswers: turnAnalyses.length,
    overall: session.averageScore,
    criteria,
    focus: chooseFocus(criteria, marked),
    answers: pairAnswers(messages, turnAnalyses),
    delivery: spoken.length > 0 ? deliveryFigures(spoken) : null,
  };
}
