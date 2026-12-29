import {
  createDefaultInterviewSetup,
  InterviewSetupState,
  normalizeSetup,
} from "@/modules/sessions/domain/setup-config";

export interface InterviewLaunchPayload extends InterviewSetupState {
  /** The session row created at launch. */
  sessionId: string;
}

const SETUP_STORAGE_KEY = "social-interaction-app.interviewSetup";
const LAUNCH_STORAGE_KEY = "social-interaction-app.interviewLaunch";

/** The library row to attach at launch, or why it cannot be attached. */
export function resolveLaunchAttachment(
  noun: "job description" | "resume",
  config: { enabled: boolean; savedId: string | null },
  selected: { id: string } | null | undefined,
): { id: string | null } | { error: string } {
  if (!config.enabled) return { id: null };
  if (!config.savedId) {
    return {
      error: `Choose or add a ${noun} before launching, or turn it off.`,
    };
  }
  if (!selected) {
    return {
      error: `That ${noun} is no longer in your library. Choose another, or turn it off.`,
    };
  }
  return { id: config.savedId };
}

// `getStorage` can throw: on the server, or when the browser blocks storage.
function readStored<T>(
  getStorage: () => Storage,
  key: string,
  parse: (value: unknown) => T | null,
): T | null {
  try {
    const raw = getStorage().getItem(key);
    return raw ? parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeStored(
  getStorage: () => Storage,
  key: string,
  value: unknown,
): void {
  try {
    getStorage().setItem(key, JSON.stringify(value));
  } catch {
    // The interview still works without a saved setup.
  }
}

export function saveInterviewSetup(setup: InterviewSetupState): void {
  writeStored(() => window.localStorage, SETUP_STORAGE_KEY, setup);
}

export function updateInterviewSetup(
  patch: Partial<InterviewSetupState>,
): void {
  const current = loadInterviewSetup() ?? createDefaultInterviewSetup();
  saveInterviewSetup({ ...current, ...patch });
}

export function loadInterviewSetup(): InterviewSetupState | null {
  return readStored(
    () => window.localStorage,
    SETUP_STORAGE_KEY,
    (value) => normalizeSetup(value as Partial<InterviewSetupState>),
  );
}

export function getSetupHref(
  setup: Partial<InterviewSetupState>,
  sessionId?: string,
): string {
  const params = new URLSearchParams();

  if (sessionId) {
    params.set("session", sessionId);
  }

  if (setup.practiceMode) {
    params.set("mode", setup.practiceMode);
  }

  if (setup.scenarioValue) {
    params.set("scenario", setup.scenarioValue);
  }

  if (setup.streamResponses !== undefined) {
    params.set("stream", setup.streamResponses ? "1" : "0");
  }

  const basePath =
    setup.practiceMode === "voice" ? "/simulate/voice" : "/simulate/chat";

  return `${basePath}?${params.toString()}`;
}

export function saveInterviewLaunch(payload: InterviewLaunchPayload): void {
  writeStored(() => window.sessionStorage, LAUNCH_STORAGE_KEY, payload);
}

export function loadInterviewLaunch(): InterviewLaunchPayload | null {
  return readStored(
    () => window.sessionStorage,
    LAUNCH_STORAGE_KEY,
    (value) => {
      const launch = value as Partial<InterviewLaunchPayload>;
      if (typeof launch.sessionId !== "string" || !launch.sessionId) {
        return null;
      }
      return { ...normalizeSetup(launch), sessionId: launch.sessionId };
    },
  );
}
