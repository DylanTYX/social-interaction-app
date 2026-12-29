import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";

import { unfilledPlaceholders } from "./scenarios";

export type SetupStepId = "context" | "rounds" | "persona" | "review";

export const SETUP_STEPS: ReadonlyArray<{ id: SetupStepId; label: string }> = [
  { id: "context", label: "Brief" },
  { id: "rounds", label: "Rounds" },
  { id: "persona", label: "Interviewer" },
  { id: "review", label: "Ready" },
];

export const MIN_BRIEF_CHARS = 20;

const REQUIRED_PERSONA_FIELDS = [
  ["name", "a display name"],
  ["nationality", "a nationality"],
  ["industry", "an industry"],
  ["seniority", "a seniority"],
] as const;

/** Which of the chosen documents are known to be gone from the library. */
interface MissingDocuments {
  jobDescription: boolean;
  resume: boolean;
}

/**
 * Why a step cannot be left yet, or null when it can. An empty string blocks
 * without a message, for a step nobody has started on.
 */
export function stepBlockedReason(
  step: SetupStepId,
  setup: InterviewSetupState,
  missing: MissingDocuments,
): string | null {
  if (step === "context") {
    return (
      briefBlockedReason(setup.customScenarioBrief ?? "") ??
      documentBlockedReason(
        "job description",
        setup.jobDescription,
        missing.jobDescription,
      ) ??
      documentBlockedReason("resume", setup.resume, missing.resume)
    );
  }
  if (step === "persona") {
    const absent = REQUIRED_PERSONA_FIELDS.filter(
      ([field]) => !setup.personaConfig[field].trim(),
    ).map(([, label]) => label);
    if (absent.length > 0) return `Give the interviewer ${absent.join(", ")}.`;
  }
  return null;
}

function briefBlockedReason(brief: string): string | null {
  const length = brief.trim().length;
  if (length === 0) return "";
  if (length < MIN_BRIEF_CHARS) {
    return `Describe the role in at least ${MIN_BRIEF_CHARS} characters.`;
  }
  const placeholders = unfilledPlaceholders(brief);
  if (placeholders.length === 0) return null;
  return placeholders.length === 1
    ? `Replace ${placeholders[0]} with the real detail.`
    : `Replace ${placeholders.slice(0, 2).join(" and ")} with real details.`;
}

function documentBlockedReason(
  noun: string,
  config: { enabled: boolean; savedId: string | null },
  isMissing: boolean,
): string | null {
  if (!config.enabled) return null;
  if (!config.savedId) return `Choose or add a ${noun}, or turn it off.`;
  return isMissing
    ? `That ${noun} is no longer in your library. Choose another, or turn it off.`
    : null;
}
