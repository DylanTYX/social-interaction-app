"use client";

import { Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { patchSessionRequest } from "@/modules/sessions/client/session-actions";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { MAX_SESSION_TITLE_CHARS } from "@/shared/lib/input-limits";
import { toUserMessage } from "@/shared/lib/user-facing-error";

/** A session title renamed by clicking it. */
export function EditableTitle({
  sessionId,
  title,
  generatedTitle,
  onRenamed,
}: {
  sessionId: string;
  /** The candidate's own title, or null. */
  title: string | null;
  generatedTitle: string;
  onRenamed: (title: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  // Escape unmounts the input, which can still blur and save the draft.
  const cancelledRef = useRef(false);

  const shown = title?.trim() || generatedTitle;

  const start = () => {
    cancelledRef.current = false;
    setDraft(shown);
    setEditing(true);
  };

  const save = async () => {
    if (cancelledRef.current || saving) return;
    const next = draft.trim();
    const value = !next || next === generatedTitle ? null : next;
    if ((value ?? "") === (title?.trim() ?? "")) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const session = await patchSessionRequest(sessionId, { title: value });
      onRenamed(session.title);
      setEditing(false);
    } catch (err) {
      toast.error(
        toUserMessage(err, "Couldn't rename this interview. Try again."),
      );
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <form
        className="space-y-1"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Input
          autoFocus
          value={draft}
          maxLength={MAX_SESSION_TITLE_CHARS}
          disabled={saving}
          aria-label="Interview title"
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void save()}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              cancelledRef.current = true;
              setEditing(false);
            }
          }}
          className="h-auto rounded-lg border-primary bg-card px-2 font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl"
        />
        <p className="text-xs text-muted-foreground">
          Enter to save · Esc to cancel · clear it to use the generated title
        </p>
      </form>
    );
  }

  return (
    <h1 className="font-display text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
      <Button
        type="button"
        variant="ghost"
        size="inline"
        onClick={start}
        title="Rename this interview"
        className="group max-w-full items-start text-left text-3xl font-semibold whitespace-normal sm:text-4xl hover:bg-transparent hover:text-foreground focus-visible:ring-ring/50"
      >
        <span className="min-w-0 break-words">{shown}</span>
        <Pencil
          className="mt-2 size-4 shrink-0 text-muted-foreground/70 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 print:hidden"
          aria-hidden
        />
        <span className="sr-only">Rename</span>
      </Button>
    </h1>
  );
}
