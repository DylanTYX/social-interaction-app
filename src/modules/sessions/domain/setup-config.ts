import {
  type PersonaConfig,
  PRESET_PERSONAS,
} from "@/modules/personas/domain/persona-engine";
import {
  createDefaultInterviewLoop,
  type InterviewLoopConfig,
  normalizeInterviewLoop,
} from "@/modules/rounds/domain/interview-rounds";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";

export interface VoiceSetupConfig {
  ttsEnabled: boolean;
  /** Whether interviewers speak with the accent their nationality selects. */
  accentsEnabled: boolean;
}

type JobDescriptionSetupMode = "paste" | "upload" | "saved";

export interface JobDescriptionSetupConfig {
  enabled: boolean;
  /** The picker tab being shown. */
  mode: JobDescriptionSetupMode;
  roleTitle: string;
  company: string;
  sourceUrl: string;
  /** Never stored; see `withoutRawText`. */
  rawText: string;
  /** The chosen `job_descriptions` row. */
  savedId: string | null;
  savedTitle: string | null;
}

type ResumeSetupMode = "paste" | "upload" | "saved";

export interface ResumeSetupConfig {
  enabled: boolean;
  mode: ResumeSetupMode;
  rawText: string;
  savedId: string | null;
  savedTitle: string | null;
}

export interface InterviewSetupState {
  scenarioValue: string;
  /** Free-text brief when `scenarioValue` is `custom`. */
  customScenarioBrief?: string;
  streamResponses: boolean;
  liveCoachingEnabled: boolean;
  personaConfig: PersonaConfig;
  /** The persona library entry this persona came from. */
  personaLibraryId?: string;
  practiceMode: PracticeMode;
  interviewLoop: InterviewLoopConfig;
  voiceConfig: VoiceSetupConfig;
  jobDescription: JobDescriptionSetupConfig;
  resume: ResumeSetupConfig;
}

function createDefaultVoiceConfig(): VoiceSetupConfig {
  return {
    ttsEnabled: true,
    accentsEnabled: true,
  };
}

export function createDefaultJobDescriptionConfig(): JobDescriptionSetupConfig {
  return {
    enabled: false,
    mode: "paste",
    roleTitle: "",
    company: "",
    sourceUrl: "",
    rawText: "",
    savedId: null,
    savedTitle: null,
  };
}

export function createDefaultResumeConfig(): ResumeSetupConfig {
  return {
    enabled: false,
    mode: "paste",
    rawText: "",
    savedId: null,
    savedTitle: null,
  };
}

function normalizeResumeConfig(
  resume: Partial<ResumeSetupConfig> | undefined,
): ResumeSetupConfig {
  const defaults = createDefaultResumeConfig();

  const mode: ResumeSetupMode =
    resume?.mode === "upload" ||
    resume?.mode === "saved" ||
    resume?.mode === "paste"
      ? resume.mode
      : defaults.mode;

  return {
    enabled: Boolean(resume?.enabled),
    mode,
    rawText: resume?.rawText ?? defaults.rawText,
    savedId: resume?.savedId ?? defaults.savedId,
    savedTitle: resume?.savedTitle ?? defaults.savedTitle,
  };
}

export function normalizeVoiceConfig(
  voiceConfig: Partial<VoiceSetupConfig> | undefined,
): VoiceSetupConfig {
  const defaults = createDefaultVoiceConfig();

  return {
    ttsEnabled:
      voiceConfig?.ttsEnabled === undefined
        ? defaults.ttsEnabled
        : Boolean(voiceConfig.ttsEnabled),
    accentsEnabled:
      voiceConfig?.accentsEnabled === undefined
        ? defaults.accentsEnabled
        : Boolean(voiceConfig.accentsEnabled),
  };
}

function normalizeJobDescriptionConfig(
  jobDescription: Partial<JobDescriptionSetupConfig> | undefined,
): JobDescriptionSetupConfig {
  const defaults = createDefaultJobDescriptionConfig();

  const mode: JobDescriptionSetupMode =
    jobDescription?.mode === "upload" ||
    jobDescription?.mode === "saved" ||
    jobDescription?.mode === "paste"
      ? jobDescription.mode
      : defaults.mode;

  const savedId = jobDescription?.savedId ?? defaults.savedId;

  return {
    enabled: Boolean(jobDescription?.enabled),
    mode,
    roleTitle: jobDescription?.roleTitle ?? defaults.roleTitle,
    company: jobDescription?.company ?? defaults.company,
    sourceUrl: jobDescription?.sourceUrl ?? defaults.sourceUrl,
    rawText: "",
    savedId,
    savedTitle: jobDescription?.savedTitle ?? defaults.savedTitle,
  };
}

export function normalizeSetup(
  setup: Partial<InterviewSetupState> | null | undefined,
): InterviewSetupState {
  const baseConfig = {
    ...PRESET_PERSONAS["sarah chen"],
    strictness: 8,
    warmth: 6,
    pace: 8,
    pushback: 8,
    probingDepth: 8,
    unpredictability: 6,
  } as const;

  const defaultSetup: InterviewSetupState = {
    scenarioValue: "custom",
    customScenarioBrief: "",
    streamResponses: true,
    liveCoachingEnabled: true,
    personaConfig: {
      ...baseConfig,
      name: "Adaptive Interviewer",
    },
    practiceMode: "voice",
    interviewLoop: createDefaultInterviewLoop("voice"),
    voiceConfig: createDefaultVoiceConfig(),
    jobDescription: createDefaultJobDescriptionConfig(),
    resume: createDefaultResumeConfig(),
  };

  if (!setup) {
    return defaultSetup;
  }

  return {
    ...defaultSetup,
    ...setup,
    personaConfig: setup.personaConfig ?? defaultSetup.personaConfig,
    personaLibraryId: setup.personaLibraryId,
    customScenarioBrief:
      typeof setup.customScenarioBrief === "string"
        ? setup.customScenarioBrief
        : defaultSetup.customScenarioBrief,
    liveCoachingEnabled:
      setup.liveCoachingEnabled === undefined
        ? defaultSetup.liveCoachingEnabled
        : Boolean(setup.liveCoachingEnabled),
    practiceMode: setup.practiceMode === "text" ? "text" : "voice",
    interviewLoop: normalizeInterviewLoop(
      setup.interviewLoop,
      setup.practiceMode === "text" ? "text" : "voice",
    ),
    voiceConfig: normalizeVoiceConfig(setup.voiceConfig),
    jobDescription: normalizeJobDescriptionConfig(setup.jobDescription),
    resume: normalizeResumeConfig(setup.resume),
  };
}

export function createDefaultInterviewSetup(): InterviewSetupState {
  return normalizeSetup(null);
}
