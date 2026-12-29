"use client";

import { Plus, Tag, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";

import { patchSessionRequest } from "@/modules/sessions/client/session-actions";
import {
  addTag,
  normalizeTag,
  removeTag,
} from "@/modules/sessions/domain/session-organisation";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
  MAX_SESSION_TAG_CHARS,
  MAX_SESSION_TAGS,
} from "@/shared/lib/input-limits";
import { toUserMessage } from "@/shared/lib/user-facing-error";
import { cn } from "@/shared/lib/utils";

/** A session's tags as chips, with remove and add in place. */
export function TagEditor({
  sessionId,
  tags,
  suggestions,
  onChange,
  className,
}: {
  sessionId: string;
  tags: string[];
  suggestions: string[];
  onChange: (tags: string[]) => void;
  className?: string;
}) {
  const listId = useId();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  // Escape unmounts the input, which can still blur and commit the draft.
  const cancelledRef = useRef(false);

  const save = async (next: string[]) => {
    setSaving(true);
    try {
      const session = await patchSessionRequest(sessionId, { tags: next });
      onChange(session.tags);
    } catch (err) {
      toast.error(toUserMessage(err, "Couldn't update the tags. Try again."));
    } finally {
      setSaving(false);
    }
  };

  const commit = async () => {
    if (cancelledRef.current) return;
    const tag = normalizeTag(draft);
    setDraft("");
    setAdding(false);
    if (!tag) return;
    const next = addTag(tags, tag);
    if (next.length === tags.length) return;
    if (next.length > MAX_SESSION_TAGS) {
      toast.error(`An interview can have up to ${MAX_SESSION_TAGS} tags.`);
      return;
    }
    await save(next);
  };

  const unused = suggestions.filter(
    (suggestion) =>
      !tags.some(
        (tag) => tag.toLocaleLowerCase() === suggestion.toLocaleLowerCase(),
      ),
  );

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {tags.map((tag) => (
        <Badge
          key={tag}
          variant="outline"
          className="bg-muted/50 pr-1 text-foreground/80"
        >
          <Tag aria-hidden />
          {tag}
          <Button
            type="button"
            variant="ghost"
            onClick={() => void save(removeTag(tags, tag))}
            disabled={saving}
            aria-label={`Remove tag ${tag}`}
            className="size-4 rounded p-0 hover:bg-border has-[>svg]:px-0 print:hidden"
          >
            <X className="size-3" />
          </Button>
        </Badge>
      ))}

      {adding ? (
        <form
          className="print:hidden"
          onSubmit={(event) => {
            event.preventDefault();
            void commit();
          }}
        >
          <Input
            autoFocus
            list={listId}
            value={draft}
            maxLength={MAX_SESSION_TAG_CHARS}
            placeholder="Add a tag"
            aria-label="New tag"
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => void commit()}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                cancelledRef.current = true;
                setDraft("");
                setAdding(false);
              }
            }}
            className="h-6 w-36 bg-card px-2 py-0 text-xs shadow-none md:text-xs"
          />
          <datalist id={listId}>
            {unused.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </form>
      ) : (
        tags.length < MAX_SESSION_TAGS && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              cancelledRef.current = false;
              setAdding(true);
            }}
            disabled={saving}
            className="h-6 gap-1 border-dashed border-input bg-transparent px-2 text-xs font-normal text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground/80 has-[>svg]:px-2 print:hidden"
          >
            <Plus className="size-3" aria-hidden />
            {tags.length === 0 ? "Add tag" : "Tag"}
          </Button>
        )
      )}
    </div>
  );
}
