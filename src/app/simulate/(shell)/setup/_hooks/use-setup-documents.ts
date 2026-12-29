import { useJobDescriptions } from "@/modules/documents/hooks/use-job-descriptions";
import { useResumes } from "@/modules/documents/hooks/use-resumes";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";

function findSelected<T extends { id: string }>(
  items: T[],
  config: { enabled: boolean; savedId: string | null },
): T | null {
  if (!config.enabled || !config.savedId) return null;
  return items.find((item) => item.id === config.savedId) ?? null;
}

/**
 * The document libraries, and what the setup has picked from them. The setup
 * only holds copies, which go stale when a document is renamed or deleted.
 */
export function useSetupDocuments(setup: InterviewSetupState) {
  const jobDescriptions = useJobDescriptions();
  const resumes = useResumes();

  const jobDescription = findSelected(
    jobDescriptions.items,
    setup.jobDescription,
  );
  const resume = findSelected(resumes.items, setup.resume);

  const resolvedSetup: InterviewSetupState = {
    ...setup,
    jobDescription: {
      ...setup.jobDescription,
      savedTitle: jobDescription?.title ?? setup.jobDescription.savedTitle,
      company: jobDescription?.company ?? setup.jobDescription.company,
      roleTitle: jobDescription?.roleTitle ?? setup.jobDescription.roleTitle,
    },
    resume: {
      ...setup.resume,
      savedTitle: resume?.title ?? setup.resume.savedTitle,
    },
  };

  return {
    jobDescriptions,
    resumes,
    jobDescription,
    resume,
    /** The setup with its copies refreshed from the libraries. */
    resolvedSetup,
    missing: {
      jobDescription: jobDescriptions.status === "ready" && !jobDescription,
      resume: resumes.status === "ready" && !resume,
    },
  };
}

export type SetupDocuments = ReturnType<typeof useSetupDocuments>;
