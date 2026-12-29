import type { CompetencyCoverage } from "@/modules/assessment/domain/competencies";
import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { rubricAverage } from "@/modules/assessment/domain/rubric-average";
import {
  type InterviewLoopConfig,
  normalizeInterviewLoop,
} from "@/modules/rounds/domain/interview-rounds";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import type { DeliveryMetrics } from "@/modules/speech/domain/speech-metrics";
import {
  MAX_SCENARIO_DESCRIPTION_CHARS,
  MAX_SCENARIO_TITLE_CHARS,
} from "@/shared/lib/input-limits";

import {
  createDefaultJobDescriptionConfig,
  createDefaultResumeConfig,
  type InterviewSetupState,
  normalizeVoiceConfig,
  type VoiceSetupConfig,
} from "./setup-config";

/**
 * The setup a session was launched with, stored so it can be resumed on any
 * device.
 */
export interface SessionLaunchMeta {
  streamResponses: boolean;
  liveCoachingEnabled: boolean;
  interviewLoop: InterviewLoopConfig;
  voiceConfig: VoiceSetupConfig;
  jobDescription: InterviewSetupState["jobDescription"];
  resume?: InterviewSetupState["resume"];
  customScenarioBrief?: string;
  personaLibraryId?: string;
  /**
   * Handover note from the earlier rounds of the same loop, set by the server.
   */
  loopBrief?: string;
}

export interface LoopProgress {
  loopId: string;
  loop: InterviewLoopConfig;
  /** Rounds finished before this session. */
  completedSessionIds: string[];
}

interface SessionMetricsPayload {
  launch?: SessionLaunchMeta;
  loop?: LoopProgress;
  competencyCoverage?: CompetencyCoverage;
  dimensionSnapshots?: DimensionSnapshot[];
  deliverySnapshots?: DeliverySnapshot[];
  [key: string]: unknown;
}

/** How one spoken answer was delivered. */
export interface DeliverySnapshot {
  /** Null when the answer was too short to judge pace. */
  wpm: number | null;
  wordCount: number;
  durationSeconds: number;
  fillerCount: number;
  longPauseCount: number;
  recordedAt: string;
}

/** Per session. */
export const MAX_DELIVERY_SNAPSHOTS = 30;

export function deliverySnapshotFromMetrics(
  metrics: DeliveryMetrics,
): DeliverySnapshot {
  return {
    wpm: metrics.wpm,
    wordCount: metrics.wordCount,
    durationSeconds: metrics.durationSeconds,
    fillerCount: metrics.fillerCount,
    longPauseCount: metrics.longPauseCount,
    recordedAt: new Date().toISOString(),
  };
}

/** Drops anything malformed. */
export function parseDeliverySnapshots(value: unknown): DeliverySnapshot[] {
  if (!Array.isArray(value)) return [];
  const count = (raw: unknown) =>
    typeof raw === "number" && Number.isFinite(raw) && raw >= 0 ? raw : null;
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const row = entry as Record<string, unknown>;
    const wordCount = count(row.wordCount);
    const durationSeconds = count(row.durationSeconds);
    const fillerCount = count(row.fillerCount);
    const longPauseCount = count(row.longPauseCount);
    if (
      wordCount === null ||
      durationSeconds === null ||
      fillerCount === null ||
      longPauseCount === null ||
      typeof row.recordedAt !== "string"
    ) {
      return [];
    }
    return [
      {
        wpm: count(row.wpm),
        wordCount,
        durationSeconds,
        fillerCount,
        longPauseCount,
        recordedAt: row.recordedAt,
      },
    ];
  });
}

const MAX_DIMENSION_SNAPSHOTS = 30;

export interface DimensionSnapshot {
  clarity: number;
  specificity: number;
  confidence: number;
  star: number;
  recordedAt: string;
}

export function buildLaunchMetaFromSetup(
  setup: InterviewSetupState,
): SessionLaunchMeta {
  return {
    streamResponses: setup.streamResponses,
    liveCoachingEnabled: setup.liveCoachingEnabled,
    interviewLoop: setup.interviewLoop,
    voiceConfig: setup.voiceConfig,
    jobDescription: setup.jobDescription,
    resume: setup.resume,
    customScenarioBrief: setup.customScenarioBrief,
    personaLibraryId: setup.personaLibraryId,
  };
}

function parseSessionMetrics(
  metrics: Record<string, unknown> | null | undefined,
): SessionMetricsPayload {
  if (!metrics || typeof metrics !== "object") {
    return {};
  }
  return metrics as SessionMetricsPayload;
}

export function dimensionSnapshotFromAnalysis(
  analysis: AnalysisResult,
): DimensionSnapshot {
  return {
    clarity: Math.round(analysis.confidenceIndicators.clarity * 10),
    specificity: Math.round(
      (10 - analysis.specificityMetrics.vaguenessScore) * 10,
    ),
    confidence: Math.round(
      analysis.confidenceIndicators.assertivenessScore * 10,
    ),
    star: Math.round(rubricAverage(analysis) * 10),
    recordedAt: new Date().toISOString(),
  };
}

/** For the first round of a loop. */
export function buildLoopProgress(
  launch: SessionLaunchMeta,
): LoopProgress | null {
  if (!launch.interviewLoop.enabled) return null;
  return {
    loopId: crypto.randomUUID(),
    loop: launch.interviewLoop,
    completedSessionIds: [],
  };
}

export function appendDimensionSnapshot(
  metrics: SessionMetricsPayload,
  analysis: AnalysisResult,
): SessionMetricsPayload {
  const snapshot = dimensionSnapshotFromAnalysis(analysis);
  const existing = metrics.dimensionSnapshots ?? [];
  return {
    ...metrics,
    dimensionSnapshots: [...existing, snapshot].slice(-MAX_DIMENSION_SNAPSHOTS),
  };
}

/** The JSON columns, with `metrics` as the fallback for older rows. */
interface SessionColumns {
  metrics: Record<string, unknown> | null;
  launchMeta?: SessionLaunchMeta | null;
  loopProgress?: LoopProgress | null;
  competencyCoverage?: CompetencyCoverage | null;
}

export function readLaunchMeta(
  session: SessionColumns,
): SessionLaunchMeta | undefined {
  return session.launchMeta ?? parseSessionMetrics(session.metrics).launch;
}

/** Switches off any attachment whose document has since been deleted. */
export function withoutDeletedAttachments(
  launch: SessionLaunchMeta,
  session: { jobDescriptionId: string | null; resumeId: string | null },
): Pick<InterviewSetupState, "jobDescription" | "resume"> {
  // Older sessions may lack either field.
  const jobDescription =
    launch.jobDescription ?? createDefaultJobDescriptionConfig();
  const resume = launch.resume ?? createDefaultResumeConfig();
  return {
    jobDescription: isDeleted(jobDescription, session.jobDescriptionId)
      ? { ...jobDescription, enabled: false, savedId: null }
      : jobDescription,
    resume: isDeleted(resume, session.resumeId)
      ? { ...resume, enabled: false, savedId: null, savedTitle: null }
      : resume,
  };
}

function isDeleted(
  snapshot: { enabled: boolean; savedId?: string | null },
  columnId: string | null,
): boolean {
  return Boolean(snapshot.enabled && snapshot.savedId && !columnId);
}

export function readLoopProgress(
  session: SessionColumns,
): LoopProgress | undefined {
  return session.loopProgress ?? parseSessionMetrics(session.metrics).loop;
}

export function readCompetencyCoverage(session: SessionColumns): unknown {
  return (
    session.competencyCoverage ??
    parseSessionMetrics(session.metrics).competencyCoverage
  );
}

const MAX_LOOP_ROUNDS = 10;

function clampText(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
}

/** The text already lives in its own table, so it is not stored twice. */
function withoutRawText<T extends { rawText?: unknown } | undefined | null>(
  config: T,
): T {
  if (!config || typeof config !== "object") return config;
  return { ...config, rawText: "" };
}

export function sanitizeLaunchMeta(
  value: unknown,
  practiceMode: PracticeMode,
): SessionLaunchMeta | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Partial<SessionLaunchMeta>;

  const loop = normalizeInterviewLoop(input.interviewLoop, practiceMode);
  const rounds = loop.rounds.slice(0, MAX_LOOP_ROUNDS).map((round) => ({
    ...round,
    title: clampText(round.title, MAX_SCENARIO_TITLE_CHARS) ?? round.title,
    focus:
      clampText(round.focus, MAX_SCENARIO_DESCRIPTION_CHARS) ?? round.focus,
  }));

  return {
    streamResponses: Boolean(input.streamResponses),
    liveCoachingEnabled: Boolean(input.liveCoachingEnabled),
    interviewLoop: {
      ...loop,
      rounds,
      enabled: loop.enabled && rounds.length > 1,
      currentRoundIndex: Math.max(
        0,
        Math.min(rounds.length - 1, loop.currentRoundIndex),
      ),
    },
    voiceConfig: normalizeVoiceConfig(input.voiceConfig),
    jobDescription: withoutRawText(
      input.jobDescription as SessionLaunchMeta["jobDescription"],
    ),
    resume: withoutRawText(input.resume),
    customScenarioBrief: clampText(
      input.customScenarioBrief,
      MAX_SCENARIO_DESCRIPTION_CHARS,
    ),
    personaLibraryId: clampText(input.personaLibraryId, 100),
    // `loopBrief` is left out so that a client cannot set it.
  };
}
