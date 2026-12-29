import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";

/** Which of the chosen documents are known to be gone from the library. */
interface MissingDocuments {
  jobDescription: boolean;
  resume: boolean;
}

/** What is still needed before an interview can start, or null. */
export function setupBlockedReason(
  setup: InterviewSetupState,
  missing: MissingDocuments,
): string | null {
  if (!setup.customScenarioBrief?.trim()) return "Add the role first.";
  return (
    documentBlockedReason(
      "job description",
      setup.jobDescription,
      missing.jobDescription,
    ) ?? documentBlockedReason("resume", setup.resume, missing.resume)
  );
}

function documentBlockedReason(
  noun: string,
  config: { enabled: boolean; savedId: string | null },
  isMissing: boolean,
): string | null {
  if (!config.enabled) return null;
  if (!config.savedId) return `Choose a ${noun}, or turn it off.`;
  return isMissing
    ? `That ${noun} was deleted. Choose another, or turn it off.`
    : null;
}
