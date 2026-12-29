import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import {
  type InterviewLoopConfig,
  normalizeInterviewLoop,
} from "@/modules/rounds/domain/interview-rounds";
import {
  type DeliverySnapshot,
  parseDeliverySnapshots,
  type SessionLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";
import {
  createDefaultInterviewSetup,
  type InterviewSetupState,
  normalizeVoiceConfig,
  type VoiceSetupConfig,
} from "@/modules/sessions/domain/setup-config";

import type { InterviewLaunchPayload } from "./interview-setup";

/** What an interview screen needs before it can run. */
export interface BootstrapState {
  status: "loading" | "ready" | "redirect-setup" | "redirect-voice" | "error";
  error: string | null;
  personaConfig: PersonaConfig;
  scenarioValue: string;
  customScenarioBrief: string;
  streamResponses: boolean;
  liveCoachingEnabled: boolean;
  interviewLoop: InterviewLoopConfig;
  sessionId: string | null;
  jobDescriptionTitle: string | null;
  /** The job description this session was set up with has since been deleted. */
  jobDescriptionMissing: boolean;
  voiceConfig: VoiceSetupConfig;
  /** Transcript and scoring history, when this load resumed a session. */
  resumed: ResumedTranscript | null;
}

export interface ResumedMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface LastTurnDecision {
  strategy: string | null;
  confidence: number | null;
}

interface ResumedTranscript {
  messages: ResumedMessage[];
  analyses: AnalysisResult[];
  lastDecision: LastTurnDecision | null;
  deliverySnapshots: DeliverySnapshot[];
}

interface ResumedSessionRow {
  id: string;
  practiceMode: string;
  scenarioValue: string;
  scenarioDescription: string | null;
  personaConfig: PersonaConfig;
  jobDescriptionId: string | null;
  resumeId: string | null;
  metrics?: Record<string, unknown> | null;
}

/** The body of `GET /api/sessions/[id]/resume`. */
export interface ResumePayload {
  session: ResumedSessionRow;
  launch: SessionLaunchMeta | null;
  jobDescription: {
    id: string;
    title: string;
    roleTitle: string | null;
  } | null;
  resume: { id: string; title: string } | null;
  messages?: Array<{
    id: string;
    role: string;
    content: string;
    createdAt: string;
  }>;
  turnAnalyses?: Array<{
    analysis: unknown;
    strategy?: string | null;
    confidence?: number | null;
  }>;
}

const DEFAULT = createDefaultInterviewSetup();

export const EMPTY_BOOTSTRAP: BootstrapState = {
  status: "loading",
  error: null,
  personaConfig: DEFAULT.personaConfig,
  scenarioValue: DEFAULT.scenarioValue,
  customScenarioBrief: "",
  streamResponses: DEFAULT.streamResponses,
  liveCoachingEnabled: DEFAULT.liveCoachingEnabled,
  interviewLoop: DEFAULT.interviewLoop,
  sessionId: null,
  jobDescriptionTitle: null,
  jobDescriptionMissing: false,
  voiceConfig: DEFAULT.voiceConfig,
  resumed: null,
};

export function readResumedTranscript(
  payload: ResumePayload,
): ResumedTranscript {
  const turnAnalyses = payload.turnAnalyses ?? [];
  const last = turnAnalyses.at(-1);

  return {
    messages: (payload.messages ?? []).map((row) => ({
      id: row.id,
      role: row.role === "user" ? "user" : "assistant",
      content: row.content,
      createdAt: row.createdAt,
    })),
    analyses: turnAnalyses
      .map((row) => row.analysis as AnalysisResult)
      .filter(Boolean),
    deliverySnapshots: parseDeliverySnapshots(
      payload.session?.metrics?.deliverySnapshots,
    ),
    lastDecision: last
      ? {
          strategy: typeof last.strategy === "string" ? last.strategy : null,
          confidence:
            typeof last.confidence === "number" ? last.confidence : null,
        }
      : null,
  };
}

/** `?scenario=` and `?stream=` win over the launch payload. */
export function launchToBootstrap(
  launch: InterviewLaunchPayload,
  searchParams: Pick<URLSearchParams, "get">,
  jobDescriptionMissing = false,
): BootstrapState {
  const streamOverride = searchParams.get("stream");
  const { jobDescription } = launch;

  return {
    status: "ready",
    error: null,
    resumed: null,
    personaConfig: launch.personaConfig,
    scenarioValue: searchParams.get("scenario") ?? launch.scenarioValue,
    customScenarioBrief: launch.customScenarioBrief ?? "",
    streamResponses:
      streamOverride === null ? launch.streamResponses : streamOverride === "1",
    liveCoachingEnabled:
      launch.liveCoachingEnabled ?? DEFAULT.liveCoachingEnabled,
    interviewLoop: normalizeInterviewLoop(
      launch.interviewLoop,
      launch.practiceMode,
    ),
    sessionId: launch.sessionId,
    jobDescriptionTitle:
      jobDescription.enabled && jobDescription.savedId
        ? (jobDescription.savedTitle ??
          (jobDescription.roleTitle.trim() || "Job description"))
        : null,
    jobDescriptionMissing,
    voiceConfig: launch.voiceConfig,
  };
}

export function isJobDescriptionMissing(
  launch: SessionLaunchMeta | null,
  session: { jobDescriptionId: string | null },
  jobDescription: { id: string } | null,
): boolean {
  return isAttachmentMissing(
    launch?.jobDescription,
    session.jobDescriptionId,
    jobDescription,
  );
}

export function isResumeMissing(
  launch: SessionLaunchMeta | null,
  session: { resumeId: string | null },
  resume: { id: string } | null,
): boolean {
  return isAttachmentMissing(launch?.resume, session.resumeId, resume);
}

/**
 * Deleting a document nulls the session's foreign key, but the launch snapshot
 * still names it.
 */
function isAttachmentMissing(
  snapshot: { enabled?: boolean; savedId?: string | null } | undefined,
  columnId: string | null,
  live: { id: string } | null,
): boolean {
  return Boolean(snapshot?.enabled && snapshot.savedId && !live && !columnId);
}

/** Rebuild the launch payload from a stored session, dropping deleted documents. */
export function sessionRowToLaunch(
  session: ResumedSessionRow,
  launch: SessionLaunchMeta | null,
  jobDescription: ResumePayload["jobDescription"],
  resume: ResumePayload["resume"],
): { launch: InterviewLaunchPayload; jobDescriptionMissing: boolean } {
  const practiceMode = session.practiceMode === "voice" ? "voice" : "text";
  const jobDescriptionMissing = isJobDescriptionMissing(
    launch,
    session,
    jobDescription,
  );

  const setup: InterviewSetupState = {
    ...DEFAULT,
    scenarioValue: session.scenarioValue,
    customScenarioBrief:
      launch?.customScenarioBrief ??
      (session.scenarioValue === "custom"
        ? (session.scenarioDescription ?? "")
        : ""),
    streamResponses: launch?.streamResponses ?? DEFAULT.streamResponses,
    liveCoachingEnabled:
      launch?.liveCoachingEnabled ?? DEFAULT.liveCoachingEnabled,
    interviewLoop: normalizeInterviewLoop(launch?.interviewLoop, practiceMode),
    personaConfig: session.personaConfig,
    personaLibraryId: launch?.personaLibraryId,
    practiceMode,
    voiceConfig: normalizeVoiceConfig(launch?.voiceConfig),
    jobDescription: jobDescriptionMissing
      ? { ...DEFAULT.jobDescription, enabled: false }
      : (launch?.jobDescription ?? {
          ...DEFAULT.jobDescription,
          enabled: Boolean(session.jobDescriptionId || jobDescription),
          savedId: jobDescription?.id ?? session.jobDescriptionId,
          savedTitle: jobDescription?.title ?? null,
          roleTitle: jobDescription?.roleTitle ?? "",
        }),
    resume: isResumeMissing(launch, session, resume)
      ? { ...DEFAULT.resume, enabled: false }
      : (launch?.resume ?? {
          ...DEFAULT.resume,
          enabled: Boolean(session.resumeId || resume),
          savedId: resume?.id ?? session.resumeId,
          savedTitle: resume?.title ?? null,
        }),
  };

  return {
    launch: { ...setup, sessionId: session.id },
    jobDescriptionMissing,
  };
}
