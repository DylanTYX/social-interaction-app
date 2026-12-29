"use client";

import { useState } from "react";

import { FullDaySection } from "@/modules/interview/components/setup/full-day-section";
import { InterviewerDialog } from "@/modules/interview/components/setup/interviewer-dialog";
import { LevelSection } from "@/modules/interview/components/setup/level-section";
import { RoleSection } from "@/modules/interview/components/setup/role-section";
import { RoundTypeSection } from "@/modules/interview/components/setup/round-type-section";
import {
  SetupBar,
  SetupPanel,
  type StartState,
} from "@/modules/interview/components/setup/setup-panel";
import { setupBlockedReason } from "@/modules/interview/domain/setup-check";
import { usePersonaLibrary } from "@/modules/personas/hooks/use-persona-library";
import {
  changeRoundType,
  createFullDay,
  createSingleRound,
  type InterviewRoundType,
} from "@/modules/rounds/domain/interview-rounds";
import { Button } from "@/shared/components/ui/button";

import { useLaunchInterview } from "../_hooks/use-launch-interview";
import { useMicrophoneCheck } from "../_hooks/use-microphone-check";
import { usePracticeLevel } from "../_hooks/use-practice-level";
import { useSetupDocuments } from "../_hooks/use-setup-documents";
import { useSetupDraft } from "../_hooks/use-setup-draft";

/** Three questions, and what they add up to. */
export function SetupForm() {
  const { setup, updateSetup, updateMode } = useSetupDraft();
  const personas = usePersonaLibrary();
  const practice = usePracticeLevel(setup, updateSetup, personas.library);
  const documents = useSetupDocuments(setup);
  const microphone = useMicrophoneCheck();
  const launch = useLaunchInterview({
    setup,
    documents,
    personas: personas.library,
  });
  const [isChoosing, setIsChoosing] = useState(false);

  const { interviewLoop, personaConfig } = setup;
  const isFullDay = interviewLoop.enabled;

  const chooseType = (type: InterviewRoundType) =>
    updateSetup({
      interviewLoop: {
        ...interviewLoop,
        rounds: [changeRoundType(interviewLoop.rounds[0], type)],
      },
    });

  const start: StartState = {
    blockedReason: setupBlockedReason(setup, documents.missing),
    busyLabel:
      microphone.status === "checking"
        ? "Checking your microphone…"
        : launch.isLaunching
          ? "Starting…"
          : null,
    error: launch.error ?? microphone.message,
    onStart: () => {
      void (async () => {
        if (setup.practiceMode === "voice" && !(await microphone.check())) {
          return;
        }
        await launch.launch();
      })();
    },
  };

  const changeMode: typeof updateMode = (mode) => {
    microphone.reset();
    updateMode(mode);
  };

  const panel = (
    <SetupPanel
      setup={setup}
      start={start}
      onUpdate={updateSetup}
      onModeChange={changeMode}
      onChangeInterviewer={() => setIsChoosing(true)}
    />
  );

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10">
      <div className="space-y-9">
        <RoleSection
          setup={setup}
          jobDescriptions={documents.jobDescriptions}
          resumes={documents.resumes}
          onUpdate={updateSetup}
        />
        {isFullDay ? (
          <FullDaySection
            loop={interviewLoop}
            personas={personas.library}
            personaName={personaConfig.name}
            onChange={(next) => updateSetup({ interviewLoop: next })}
            onLeave={() =>
              updateSetup({ interviewLoop: createSingleRound(interviewLoop) })
            }
          />
        ) : (
          <RoundTypeSection
            value={interviewLoop.rounds[0].type}
            onChange={chooseType}
          />
        )}
        <LevelSection
          value={practice.level}
          isAdjusted={practice.isAdjusted}
          onChange={practice.choose}
          onUndo={practice.undo}
        />
      </div>

      <aside aria-label="Your interview" className="lg:sticky lg:top-8">
        <div className="rounded-2xl border border-border bg-muted/50 p-5">
          <h2 className="mb-5 font-display text-lg font-semibold tracking-tight">
            Your interview
          </h2>
          {panel}
        </div>
        {!isFullDay && (
          <Button
            type="button"
            variant="link"
            onClick={() =>
              updateSetup({
                interviewLoop: createFullDay(
                  interviewLoop.rounds[0],
                  [
                    setup.customScenarioBrief,
                    documents.jobDescription?.title,
                  ].join(" "),
                ),
              })
            }
            className="mt-2 w-full"
          >
            Practise a full day of rounds instead
          </Button>
        )}
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <SetupBar setup={setup} start={start} onModeChange={changeMode} />
      </div>

      <InterviewerDialog
        open={isChoosing}
        onOpenChange={setIsChoosing}
        current={{ config: personaConfig, libraryId: setup.personaLibraryId }}
        library={personas}
        onChoose={({ config, libraryId }) =>
          updateSetup({ personaConfig: config, personaLibraryId: libraryId })
        }
      />
    </div>
  );
}
