import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  getSetupHref,
  resolveLaunchAttachment,
  saveInterviewLaunch,
  saveInterviewSetup,
} from "@/modules/interview/domain/interview-setup";
import { resolveScenarioForLaunch } from "@/modules/interview/domain/scenarios";
import {
  personaConfigEquals,
  type PersonaLibraryEntry,
} from "@/modules/personas/domain/persona-library";
import {
  buildRoundScenarioDescription,
  buildRoundScenarioTitle,
  getCurrentRound,
} from "@/modules/rounds/domain/interview-rounds";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import { buildLaunchMetaFromSetup } from "@/modules/sessions/domain/session-launch-meta";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";
import { readJson } from "@/shared/lib/fetch-json";
import { fetchWithRetry } from "@/shared/lib/fetch-retry";
import { toUserMessage, UserFacingError } from "@/shared/lib/user-facing-error";

import type { SetupDocuments } from "./use-setup-documents";

/** The mode the first round opens in, which a loop can set for itself. */
export function getLaunchMode(setup: InterviewSetupState): PracticeMode {
  return setup.interviewLoop.enabled
    ? getCurrentRound(setup.interviewLoop).practiceMode
    : setup.practiceMode;
}

/** The library entry the interviewer still matches, or null once edited. */
function findPersonaId(
  setup: InterviewSetupState,
  personas: PersonaLibraryEntry[],
): string | null {
  const active = personas.find((entry) => entry.id === setup.personaLibraryId);
  return active && personaConfigEquals(setup.personaConfig, active.config)
    ? active.id
    : null;
}

function attachmentId(
  ...args: Parameters<typeof resolveLaunchAttachment>
): string | null {
  const result = resolveLaunchAttachment(...args);
  if ("error" in result) throw new UserFacingError(result.error);
  return result.id;
}

/** Creates the session and opens the interview room. */
export function useLaunchInterview({
  setup,
  documents: { jobDescription, resume, resolvedSetup },
  personas,
}: {
  setup: InterviewSetupState;
  documents: SetupDocuments;
  personas: PersonaLibraryEntry[];
}) {
  const router = useRouter();
  const [isLaunching, setIsLaunching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const launch = async () => {
    setError(null);
    setIsLaunching(true);

    try {
      saveInterviewSetup(setup);

      const practiceMode = getLaunchMode(setup);
      const scenario = resolveScenarioForLaunch(setup);
      const jobDescriptionId = attachmentId(
        "job description",
        setup.jobDescription,
        jobDescription,
      );
      const resumeId = attachmentId("resume", setup.resume, resume);

      const response = await fetchWithRetry("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          practiceMode,
          scenarioValue: setup.scenarioValue,
          scenarioTitle: buildRoundScenarioTitle(
            scenario.title,
            setup.interviewLoop,
          ),
          scenarioDescription: buildRoundScenarioDescription(
            scenario.description,
            setup.interviewLoop,
          ),
          personaId: findPersonaId(setup, personas),
          jobDescriptionId,
          resumeId,
          personaConfig: setup.personaConfig,
          launchMeta: buildLaunchMetaFromSetup(resolvedSetup),
        }),
      });
      const { session } = await readJson<{ session: { id: string } }>(response);

      saveInterviewLaunch({
        ...resolvedSetup,
        practiceMode,
        sessionId: session.id,
        jobDescription: {
          ...resolvedSetup.jobDescription,
          savedId: jobDescriptionId,
        },
        resume: { ...resolvedSetup.resume, savedId: resumeId },
      });
      router.push(getSetupHref(setup, session.id));
    } catch (caught) {
      setError(
        toUserMessage(caught, "Couldn't start the interview. Try again."),
      );
    } finally {
      setIsLaunching(false);
    }
  };

  return { isLaunching, error, launch };
}
