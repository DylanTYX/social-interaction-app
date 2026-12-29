"use client";

import { Check, Eraser, X } from "lucide-react";
import { useState } from "react";

import { InlineError } from "@/shared/components/inline-error";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import { readJson } from "@/shared/lib/fetch-json";
import { toUserMessage } from "@/shared/lib/user-facing-error";

/** Below this there is no page furniture worth stripping. */
const MIN_TIDY_CHARS = 400;

interface TidyResult {
  cleanedText: string;
  roleTitle: string | null;
  company: string | null;
}

/** Offers to strip page furniture out of a pasted job posting. */
export function TidyJobDescription({
  rawText,
  onApply,
}: {
  rawText: string;
  /** Applied only when the user accepts; also carries any extracted fields. */
  onApply: (result: TidyResult) => void;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The text as it was before tidying, kept so this is reversible. */
  const [previous, setPrevious] = useState<string | null>(null);
  /** The text tidying produced, to notice when it has since been edited. */
  const [applied, setApplied] = useState<string | null>(null);

  const trimmedLength = rawText.trim().length;

  const handleTidy = async () => {
    setWorking(true);
    setError(null);
    try {
      const response = await fetch("/api/job-descriptions/clean", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });
      const result = await readJson<TidyResult>(response);
      setPrevious(rawText);
      setApplied(result.cleanedText);
      onApply(result);
    } catch (err) {
      setError(toUserMessage(err, "Couldn't tidy that up. Save it as-is."));
    } finally {
      setWorking(false);
    }
  };

  const handleUndo = () => {
    if (previous === null) return;
    onApply({ cleanedText: previous, roleTitle: null, company: null });
    setPrevious(null);
    setApplied(null);
  };

  // Only while the text is still the one the panel describes.
  if (previous !== null && applied !== null && rawText === applied) {
    const removed = previous.trim().length - trimmedLength;
    const percent = Math.round((removed / previous.trim().length) * 100);

    return (
      <Alert
        variant="success"
        role="status"
        className="flex flex-wrap items-center gap-3 bg-success-subtle/70 px-3 py-2 animate-in fade-in-0 slide-in-from-top-1 duration-200 ease-soft"
      >
        <Check className="shrink-0 translate-y-0! text-success!" />
        <AlertDescription className="flex-1 text-xs">
          {removed > 0
            ? `Removed ${removed.toLocaleString()} characters of page furniture — about ${percent}%. Read it over before saving.`
            : "Nothing worth removing — the text is unchanged."}
        </AlertDescription>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleUndo}
          className="h-7 gap-1.5 text-xs text-success-emphasis hover:bg-success-muted"
        >
          <X className="size-3.5" />
          Undo
        </Button>
      </Alert>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleTidy()}
          disabled={trimmedLength < MIN_TIDY_CHARS}
          isPending={working}
          pendingLabel="Tidying up…"
        >
          <Eraser />
          Tidy this up
        </Button>
        <p className="text-xs text-muted-foreground">
          {trimmedLength < MIN_TIDY_CHARS
            ? "Paste the full posting to enable this."
            : "Strips navigation, cookie notices and boilerplate so the interviewer reads only the role."}
        </p>
      </div>

      {error && <InlineError className="text-xs">{error}</InlineError>}
    </div>
  );
}
