"use client";

import { useState } from "react";

import { normalizeTag } from "@/modules/sessions/domain/session-organisation";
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
import { MAX_SESSION_TAG_CHARS } from "@/shared/lib/input-limits";

const MAX_SUGGESTIONS = 10;

/** Add one tag to every selected session. */
export function BulkTagDialog({
  open,
  onOpenChange,
  count,
  suggestions,
  onAddTag,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  suggestions: string[];
  onAddTag: (tag: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const tag = normalizeTag(draft);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!tag) return;
            onAddTag(tag);
            setDraft("");
            onOpenChange(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>
              Add a tag to {count} session{count === 1 ? "" : "s"}
            </DialogTitle>
            <DialogDescription>
              Sessions that already have it are left as they are.
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            className="my-4"
            value={draft}
            maxLength={MAX_SESSION_TAG_CHARS}
            placeholder="e.g. Acme, final round"
            aria-label="Tag"
            onChange={(event) => setDraft(event.target.value)}
          />
          {suggestions.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {suggestions.slice(0, MAX_SUGGESTIONS).map((suggestion) => (
                <Button
                  key={suggestion}
                  type="button"
                  variant="outline"
                  onClick={() => setDraft(suggestion)}
                  className="h-6 bg-muted/50 px-2 text-xs font-normal text-foreground/80 shadow-none hover:bg-muted hover:text-foreground/80"
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!tag}>
              Add tag
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
