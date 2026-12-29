import { useState } from "react";

import {
  findEntryMatchingConfig,
  type PersonaLibraryEntry,
} from "@/modules/personas/domain/persona-library";
import { questionsForRound } from "@/modules/rounds/domain/round-length";
import {
  levelDefaults,
  matchesLevel,
  type PracticeLevel,
  setLoopQuestions,
} from "@/modules/sessions/domain/practice-level";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";

/** The choices a level replaces. */
type ReplacedChoices = Pick<
  InterviewSetupState,
  "level" | "personaConfig" | "personaLibraryId" | "liveCoachingEnabled"
> & { questions: number };

/** The chosen level, whether it was adjusted, and a way back to lost changes. */
export function usePracticeLevel(
  setup: InterviewSetupState,
  updateSetup: (partial: Partial<InterviewSetupState>) => void,
  library: PersonaLibraryEntry[],
) {
  const [replaced, setReplaced] = useState<ReplacedChoices | null>(null);
  const { level, interviewLoop } = setup;
  const isAsFilledIn = level !== undefined && matchesLevel(level, setup);

  const choose = (next: PracticeLevel) => {
    if (!isAsFilledIn) {
      setReplaced({
        level,
        personaConfig: setup.personaConfig,
        personaLibraryId: setup.personaLibraryId,
        liveCoachingEnabled: setup.liveCoachingEnabled,
        questions: questionsForRound(interviewLoop.rounds[0]),
      });
    }
    const defaults = levelDefaults(next, interviewLoop);
    updateSetup({
      ...defaults,
      personaLibraryId: findEntryMatchingConfig(defaults.personaConfig, library)
        ?.id,
    });
  };

  const undo = () => {
    if (!replaced) return;
    const { questions, ...choices } = replaced;
    updateSetup({
      ...choices,
      // The kind of interview may have changed since, and is kept.
      interviewLoop: setLoopQuestions(interviewLoop, questions),
    });
    setReplaced(null);
  };

  return {
    level,
    isAdjusted: level !== undefined && !isAsFilledIn,
    choose,
    /** Null when nothing was lost, or once the new choices are changed too. */
    undo: replaced && isAsFilledIn ? undo : null,
  };
}
