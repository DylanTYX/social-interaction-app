"use client";

import { type ReactNode, useState } from "react";

import { InlineError } from "@/shared/components/inline-error";
import { Button } from "@/shared/components/ui/button";
import { Field, fieldHintId } from "@/shared/components/ui/field";

import { DocumentInput } from "./document-input";

/** Enough text to be worth a confirmation before throwing it away. */
export const DRAFT_WORTH_KEEPING_CHARS = 40;

/** What every add form takes from the page or dialog that hosts it. */
export interface DocumentAddFormProps<TDraft> {
  draft: TDraft;
  onDraftChange: (next: TDraft) => void;
  onSubmitText: () => void;
  onSubmitFile: (file: File) => void;
  busy: boolean;
  error?: string | null;
  submitLabel?: string;
}

/** A document's own fields, its text or PDF, and the button that saves it. */
export function DocumentAddForm({
  textId,
  label,
  hint,
  placeholder,
  minChars,
  text,
  onTextChange,
  onSubmitText,
  onSubmitFile,
  busy,
  error,
  submitLabel,
  fields,
  textTools,
}: {
  textId: string;
  label: string;
  hint: string;
  placeholder: string;
  minChars: number;
  text: string;
  onTextChange: (next: string) => void;
  /** The fields above the text. */
  fields: ReactNode;
  /** Shown under the text. */
  textTools?: ReactNode;
  submitLabel: string;
} & Omit<
  DocumentAddFormProps<never>,
  "draft" | "onDraftChange" | "submitLabel"
>) {
  const [rejection, setRejection] = useState<string | null>(null);

  const length = text.trim().length;
  const message = rejection ?? error;

  return (
    <div className="space-y-6">
      {fields}

      <Field
        label={label}
        htmlFor={textId}
        hint={hint}
        aside={
          <span className="text-xs text-muted-foreground tabular-nums">
            {length.toLocaleString()} chars
          </span>
        }
      >
        <DocumentInput
          id={textId}
          aria-describedby={fieldHintId(textId)}
          value={text}
          onChange={(next) => {
            setRejection(null);
            onTextChange(next);
          }}
          placeholder={placeholder}
          busy={busy}
          onFile={(file) => {
            setRejection(null);
            onSubmitFile(file);
          }}
          onReject={setRejection}
          footer="Paste text, or drop a PDF here"
          actions={
            <Button
              type="button"
              size="sm"
              onClick={onSubmitText}
              disabled={busy || length < minChars}
            >
              {busy ? "Saving…" : submitLabel}
            </Button>
          }
        />
      </Field>

      {textTools}

      {message && <InlineError>{message}</InlineError>}
    </div>
  );
}
