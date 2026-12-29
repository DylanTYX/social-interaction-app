import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import {
  loadInterviewSetup,
  saveInterviewSetup,
} from "@/modules/interview/domain/interview-setup";
import {
  createSingleRound,
  isRoundType,
} from "@/modules/rounds/domain/interview-rounds";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import {
  createDefaultInterviewSetup,
  type InterviewSetupState,
} from "@/modules/sessions/domain/setup-config";

/** Settings in the link win over saved ones. */
function withLinkSettings(
  setup: InterviewSetupState,
  searchParams: Pick<URLSearchParams, "get">,
): InterviewSetupState {
  const stream = searchParams.get("stream");
  const mode = searchParams.get("mode");
  const type = searchParams.get("type");
  const withMode = withPracticeMode(
    setup,
    mode === "voice" || mode === "text" ? mode : setup.practiceMode,
  );
  return {
    ...withMode,
    streamResponses: stream === null ? setup.streamResponses : stream === "1",
    interviewLoop: isRoundType(type)
      ? createSingleRound(withMode.interviewLoop, type)
      : withMode.interviewLoop,
  };
}

/** Every round is answered the same way. */
function withPracticeMode(
  setup: InterviewSetupState,
  practiceMode: PracticeMode,
): InterviewSetupState {
  return {
    ...setup,
    practiceMode,
    interviewLoop: {
      ...setup.interviewLoop,
      rounds: setup.interviewLoop.rounds.map((round) => ({
        ...round,
        practiceMode,
      })),
    },
  };
}

/** The interview being set up, kept in localStorage so a refresh keeps it. */
export function useSetupDraft() {
  const searchParams = useSearchParams();
  const [setup, setSetup] = useState(() =>
    withLinkSettings(createDefaultInterviewSetup(), searchParams),
  );
  const [isHydrated, setIsHydrated] = useState(false);

  // Read after mount, because the server cannot see localStorage and its render
  // has to match the first client one.
  useEffect(() => {
    const stored = loadInterviewSetup();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setSetup(withLinkSettings(stored, searchParams));
    setIsHydrated(true);
    // Once only: a later run would discard what has been edited since.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isHydrated) saveInterviewSetup(setup);
  }, [setup, isHydrated]);

  const updateSetup = (partial: Partial<InterviewSetupState>) =>
    setSetup((current) => ({ ...current, ...partial }));

  const updateMode = (practiceMode: PracticeMode) =>
    setSetup((current) => withPracticeMode(current, practiceMode));

  return { setup, updateSetup, updateMode };
}
