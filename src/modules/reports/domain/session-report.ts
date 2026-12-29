import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import {
  getCurrentRound,
  type InterviewRoundConfig,
} from "@/modules/rounds/domain/interview-rounds";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";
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
  summary: string | null;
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

export interface ReportFigures {
  round: InterviewRoundConfig | null;
  /** Whether the round was scored on the technical rubric rather than STAR. */
  technical: boolean;
  analyses: Partial<AnalysisResult>[];
  scoredAnswers: number;
  /** A percentage, or null when nothing was scored. */
  overall: number | null;
  /** Averages out of 10, as the metrics store them. */
  communication: number | null;
  rubric: number | null;
}

function readMetric(
  metrics: Record<string, unknown> | null,
  key: string,
): number | null {
  const value = metrics?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** What a report says about a session, worked out from what was stored. */
export function readReportFigures({
  session,
  turnAnalyses,
}: Pick<SessionReport, "session" | "turnAnalyses">): ReportFigures {
  const { metrics } = session;
  // Not gated on the loop being enabled: a single targeted round has a type
  // too, and it decides the rubric.
  const loop = readLaunchMeta(session)?.interviewLoop;
  const round = loop ? getCurrentRound(loop) : null;
  return {
    round,
    technical: isTechnicalRound(round?.type),
    analyses: turnAnalyses.flatMap(({ analysis }) =>
      analysis ? [analysis as Partial<AnalysisResult>] : [],
    ),
    scoredAnswers: turnAnalyses.length,
    overall: readMetric(metrics, "averageOverallScore") ?? session.averageScore,
    communication: readMetric(metrics, "averageConfidenceScore"),
    rubric: readMetric(metrics, "averageSTARScore"),
  };
}

/** A score out of 10 as a percentage. */
export function tenthsToPercent(score: number | null): number | null {
  return score === null ? null : score * 10;
}
