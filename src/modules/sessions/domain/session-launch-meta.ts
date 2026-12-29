import type { CompetencyCoverage } from "@/modules/assessment/domain/competencies";
import {
  type InterviewLoopConfig,
  type InterviewRoundType,
  isRoundType,
  normalizeInterviewLoop,
} from "@/modules/rounds/domain/interview-rounds";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import {
  MAX_SCENARIO_DESCRIPTION_CHARS,
  MAX_SCENARIO_TITLE_CHARS,
} from "@/shared/lib/input-limits";

import { isPracticeLevel, type PracticeLevel } from "./practice-level";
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
  /** How hard the interview was set to be. */
  level?: PracticeLevel;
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
  [key: string]: unknown;
}

export function buildLaunchMetaFromSetup(
  setup: InterviewSetupState,
): SessionLaunchMeta {
  return {
    level: setup.level,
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

/** The type of interview, or behavioural where an older session has none. */
export function sessionRoundType(session: {
  launchMeta?: SessionLaunchMeta | null;
}): InterviewRoundType {
  const loop = session.launchMeta?.interviewLoop;
  const type = loop?.rounds?.[loop.currentRoundIndex ?? 0]?.type;
  return isRoundType(type) ? type : "behavioral";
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
    level: isPracticeLevel(input.level) ? input.level : undefined,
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
