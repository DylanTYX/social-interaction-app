import { ContextStep } from "@/modules/interview/components/setup/context-step";
import { FinalizeStep } from "@/modules/interview/components/setup/finalize-step";
import { LoopStep } from "@/modules/interview/components/setup/loop-step";
import { PersonaStep } from "@/modules/interview/components/setup/persona-step";
import { CUSTOM_SCENARIO_VALUE } from "@/modules/interview/domain/scenarios";

import type { SetupWizardState } from "../_hooks/use-setup-wizard";

export function CurrentStep({ wizard }: { wizard: SetupWizardState }) {
  const { setup, updateSetup, updateMode, persona, documents, microphone } =
    wizard;

  switch (wizard.step.id) {
    case "context":
      return (
        <ContextStep
          setup={setup}
          jobDescriptionLibrary={documents.jobDescriptions}
          resumeLibrary={documents.resumes}
          onModeChange={updateMode}
          onUpdate={(partial) =>
            updateSetup(
              "customScenarioBrief" in partial
                ? { ...partial, scenarioValue: CUSTOM_SCENARIO_VALUE }
                : partial,
            )
          }
        />
      );
    case "rounds":
      return (
        <LoopStep
          value={setup.interviewLoop}
          practiceMode={setup.practiceMode}
          jobDescriptionText={documents.jobDescription?.rawText ?? ""}
          personaLibrary={persona.library.library}
          onChange={(interviewLoop) => updateSetup({ interviewLoop })}
        />
      );
    case "persona":
      return (
        <PersonaStep
          value={setup.personaConfig}
          activeLibraryId={setup.personaLibraryId}
          library={persona.library}
          onPatch={persona.patch}
          onPick={persona.pick}
          onRandomize={persona.randomize}
          onSaveAsNew={persona.saveAsNew}
          onUpdateLibraryEntry={persona.updateSaved}
          onDuplicate={persona.duplicate}
        />
      );
    case "review":
      return (
        <FinalizeStep
          setup={setup}
          onUpdate={updateSetup}
          onModeChange={updateMode}
          microphoneStatus={microphone.status}
          microphoneMessage={microphone.message}
        />
      );
  }
}
