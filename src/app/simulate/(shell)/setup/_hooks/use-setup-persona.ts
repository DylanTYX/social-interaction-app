import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import {
  generateRandomPersonaConfig,
  personaIdentityComplete,
  type PersonaLibraryEntry,
} from "@/modules/personas/domain/persona-library";
import { usePersonaLibrary } from "@/modules/personas/hooks/use-persona-library";
import type { InterviewSetupState } from "@/modules/sessions/domain/setup-config";

/** Choosing, editing and saving the interviewer. */
export function useSetupPersona(
  personaConfig: PersonaConfig,
  setSetup: Dispatch<SetStateAction<InterviewSetupState>>,
) {
  const library = usePersonaLibrary();

  const setPersona = (config: PersonaConfig, libraryId: string | undefined) =>
    setSetup((current) => ({
      ...current,
      personaConfig: config,
      personaLibraryId: libraryId,
    }));

  const pick = (entry: PersonaLibraryEntry) =>
    setPersona(entry.config, entry.id);

  const patch = (partial: Partial<PersonaConfig>) =>
    setSetup((current) => ({
      ...current,
      personaConfig: { ...current.personaConfig, ...partial },
    }));

  const randomize = () => setPersona(generateRandomPersonaConfig(), undefined);

  const saveAsNew = async (name: string) => {
    const candidate = { ...personaConfig, name: name.trim() };
    if (!personaIdentityComplete(candidate)) return;
    const created = await library.createEntry(candidate);
    if (!created) {
      toast.error("Could not save persona.");
      return;
    }
    pick(created);
    toast.success(`Saved "${created.config.name}" to your library.`);
  };

  const updateSaved = async (entryId: string) => {
    const candidate = { ...personaConfig, name: personaConfig.name.trim() };
    if (!personaIdentityComplete(candidate)) return;
    const updated = await library.updateEntry(entryId, candidate);
    if (!updated) {
      toast.error("Could not update persona.");
      return;
    }
    pick(updated);
    toast.success("Persona updated.");
  };

  const duplicate = async (entryId: string) => {
    const original = library.library.find((entry) => entry.id === entryId);
    if (!original) return;
    const copy = await library.duplicateEntry(original);
    if (!copy) {
      toast.error("Could not duplicate persona.");
      return;
    }
    pick(copy);
    toast.success(`Duplicated as "${copy.config.name}".`);
  };

  return { library, pick, patch, randomize, saveAsNew, updateSaved, duplicate };
}
