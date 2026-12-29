import { PersonaConfigEditor } from "@/modules/personas/components/persona-config-editor";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import { personaIdentityComplete } from "@/modules/personas/domain/persona-library";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

/** A persona being created or edited. */
export interface PersonaDraft {
  /** Null for a persona that has not been saved yet. */
  id: string | null;
  config: PersonaConfig;
}

export function PersonaEditorDialog({
  draft,
  isSaving,
  onChange,
  onClose,
  onSave,
}: {
  /** Null while the dialog is closed. */
  draft: PersonaDraft | null;
  isSaving: boolean;
  onChange: (patch: Partial<PersonaConfig>) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const isNew = draft?.id === null;

  return (
    <Dialog
      open={draft !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {isNew ? "New interviewer" : "Edit interviewer"}
          </DialogTitle>
          <DialogDescription>
            {isNew
              ? "Saved to your library and available in every interview setup."
              : "Changes are saved to your library and used in future interviews."}
          </DialogDescription>
        </DialogHeader>
        {draft && (
          <PersonaConfigEditor
            key={draft.id}
            value={draft.config}
            onChange={onChange}
          />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={onSave}
            // The API rejects a persona without its identity fields.
            disabled={
              isSaving || !draft || !personaIdentityComplete(draft.config)
            }
          >
            {isSaving
              ? "Saving…"
              : isNew
                ? "Create interviewer"
                : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
