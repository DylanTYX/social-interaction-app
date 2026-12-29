"use client";

import { useState } from "react";
import { toast } from "sonner";

import { patchSessionRequest } from "@/modules/sessions/client/session-actions";
import { SectionCard } from "@/shared/components/section-card";
import { Button } from "@/shared/components/ui/button";
import { Textarea } from "@/shared/components/ui/textarea";
import { MAX_SESSION_NOTES_CHARS } from "@/shared/lib/input-limits";
import { toUserMessage } from "@/shared/lib/user-facing-error";

/** Private notes at the end of a report. */
export function SessionNotesCard({
  sessionId,
  notes,
  onSaved,
}: {
  sessionId: string;
  notes: string | null;
  onSaved: (notes: string | null) => void;
}) {
  const [draft, setDraft] = useState(notes ?? "");
  const [saving, setSaving] = useState(false);

  const unchanged = draft.trim() === (notes ?? "").trim();

  const save = async () => {
    setSaving(true);
    try {
      const session = await patchSessionRequest(sessionId, {
        notes: draft.trim() || null,
      });
      onSaved(session.notes);
      toast.success("Takeaways saved");
    } catch (err) {
      toast.error(
        toUserMessage(err, "Couldn't save your takeaways. Try again."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SectionCard
      title="Your takeaways"
      description="What will you do differently next time? Only you can see this."
      className="print:break-inside-avoid"
      contentClassName="space-y-3"
    >
      <Textarea
        value={draft}
        maxLength={MAX_SESSION_NOTES_CHARS}
        rows={4}
        placeholder="e.g. Lead with the result in the conflict story; slow down on the system design intro."
        onChange={(event) => setDraft(event.target.value)}
        className="print:hidden"
      />
      {notes && (
        <p className="hidden whitespace-pre-line text-sm text-foreground/80 print:block">
          {notes}
        </p>
      )}
      <div className="flex items-center justify-between gap-3 print:hidden">
        <span className="text-xs tabular-nums text-muted-foreground">
          {draft.length.toLocaleString()} /{" "}
          {MAX_SESSION_NOTES_CHARS.toLocaleString()}
        </span>
        <Button
          size="sm"
          onClick={() => void save()}
          disabled={unchanged}
          isPending={saving}
          pendingLabel="Saving…"
        >
          {unchanged && notes ? "Saved" : "Save"}
        </Button>
      </div>
    </SectionCard>
  );
}
