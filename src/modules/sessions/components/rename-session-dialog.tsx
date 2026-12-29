"use client";

import { useState } from "react";
import { toast } from "sonner";

import { patchSessionRequest } from "@/modules/sessions/client/session-actions";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { MAX_SESSION_TITLE_CHARS } from "@/shared/lib/input-limits";
import { toUserMessage } from "@/shared/lib/user-facing-error";

export interface RenameTarget {
  id: string;
  title: string | null;
  generatedTitle: string;
}

/** Rename from the sessions list. */
export function RenameSessionDialog({
  target,
  onOpenChange,
  onRenamed,
}: {
  target: RenameTarget | null;
  onOpenChange: (open: boolean) => void;
  onRenamed: (id: string, title: string | null) => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {target && (
          <RenameForm
            key={target.id}
            target={target}
            onDone={(title) => {
              onRenamed(target.id, title);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RenameForm({
  target,
  onDone,
}: {
  target: RenameTarget;
  onDone: (title: string | null) => void;
}) {
  const [draft, setDraft] = useState(target.title ?? target.generatedTitle);
  const [saving, setSaving] = useState(false);

  const save = async (value: string | null) => {
    setSaving(true);
    try {
      const session = await patchSessionRequest(target.id, { title: value });
      onDone(session.title);
    } catch (err) {
      toast.error(
        toUserMessage(err, "Couldn't rename this interview. Try again."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const next = draft.trim();
        void save(!next || next === target.generatedTitle ? null : next);
      }}
    >
      <DialogHeader>
        <DialogTitle>Rename interview</DialogTitle>
        <DialogDescription>
          Only changes how the interview is listed. The interview itself is
          untouched.
        </DialogDescription>
      </DialogHeader>
      <Input
        autoFocus
        className="my-4"
        value={draft}
        maxLength={MAX_SESSION_TITLE_CHARS}
        aria-label="Interview title"
        onChange={(event) => setDraft(event.target.value)}
      />
      <DialogFooter className="gap-2 sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          disabled={saving || target.title === null}
          onClick={() => void save(null)}
        >
          Use generated title
        </Button>
        <Button type="submit" isPending={saving} pendingLabel="Saving…">
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
