"use client";

import { type ComponentProps, useState } from "react";

import type {
  DocumentPatch,
  StoredDocument,
} from "@/modules/documents/hooks/use-document-library";
import { InlineError } from "@/shared/components/inline-error";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Field } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { toUserMessage } from "@/shared/lib/user-facing-error";
import { cn } from "@/shared/lib/utils";

/** What a page passes to either edit dialog. */
export interface DocumentEditDialogProps<TField extends string> {
  /** The document being edited, or null when the dialog is closed. */
  item: StoredDocument<TField> | null;
  onOpenChange: (open: boolean) => void;
  /** Rejects with the message to show when the change was refused. */
  onSave: (id: string, patch: DocumentPatch<TField>) => Promise<void>;
}

/** The wording and the extra fields of one kind of document. */
export interface DocumentEditConfig<TField extends string> {
  idPrefix: string;
  heading: string;
  description: string;
  titlePlaceholder: string;
  notesPlaceholder: string;
  fields: ReadonlyArray<{
    name: TField;
    id: string;
    label: string;
    placeholder: string;
    /** Shares its row with the next half-width field from `sm` up. */
    half?: boolean;
    inputProps?: Pick<ComponentProps<typeof Input>, "type" | "inputMode">;
  }>;
  textLabel: string;
  /** Follows the character count once the text differs from the saved one. */
  textChangedNote: string;
  minChars: number;
  tooShortMessage: string;
}

type DocumentEditFormProps<TField extends string> =
  DocumentEditDialogProps<TField> & {
    config: DocumentEditConfig<TField>;
  };

/** Edit a saved document. */
export function DocumentEditDialog<TField extends string>({
  item,
  ...props
}: DocumentEditFormProps<TField>) {
  return (
    <Dialog open={item !== null} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        {/* Keyed so that another document starts from its own values. */}
        {item && <DocumentEditForm key={item.id} item={item} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function DocumentEditForm<TField extends string>({
  item,
  onOpenChange,
  onSave,
  config,
}: DocumentEditFormProps<TField> & { item: StoredDocument<TField> }) {
  const { idPrefix } = config;
  const [title, setTitle] = useState(item.title);
  const [values, setValues] = useState(
    () =>
      Object.fromEntries(
        config.fields.map(({ name }) => [name, item[name] ?? ""]),
      ) as Record<TField, string>,
  );
  const [notes, setNotes] = useState(item.notes ?? "");
  const [rawText, setRawText] = useState(item.rawText);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const text = rawText.trim();
  const textChanged = text !== item.rawText.trim();

  const handleSave = async () => {
    if (!title.trim()) {
      setError("Give it a title so you can find it later.");
      return;
    }
    if (textChanged && text.length < config.minChars) {
      setError(config.tooShortMessage);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      // Null clears a field; the route leaves a missing key alone.
      const fields = Object.fromEntries(
        config.fields.map(({ name }) => [name, values[name].trim() || null]),
      ) as Record<TField, string | null>;
      await onSave(item.id, {
        title: title.trim(),
        notes: notes.trim() || null,
        ...(textChanged ? { rawText: text } : {}),
        ...fields,
      });
      onOpenChange(false);
    } catch (err) {
      setError(toUserMessage(err, "Couldn't save those changes. Try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <DialogHeader className="text-left">
        <DialogTitle>{config.heading}</DialogTitle>
        <DialogDescription>{config.description}</DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Title"
          htmlFor={`${idPrefix}-title`}
          className="sm:col-span-2"
        >
          <Input
            id={`${idPrefix}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={config.titlePlaceholder}
          />
        </Field>

        {config.fields.map((field) => (
          <Field
            key={field.name}
            label={field.label}
            htmlFor={field.id}
            className={cn(!field.half && "sm:col-span-2")}
          >
            <Input
              {...field.inputProps}
              id={field.id}
              value={values[field.name]}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  [field.name]: event.target.value,
                }))
              }
              placeholder={field.placeholder}
            />
          </Field>
        ))}

        <Field
          label="Notes"
          htmlFor={`${idPrefix}-notes`}
          className="sm:col-span-2"
        >
          <Textarea
            id={`${idPrefix}-notes`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder={config.notesPlaceholder}
            className="min-h-24 resize-y"
          />
        </Field>

        <Field
          label={config.textLabel}
          htmlFor={`${idPrefix}-text`}
          className="sm:col-span-2"
          aside={
            <span className="text-xs text-muted-foreground tabular-nums">
              {text.length.toLocaleString()} chars
              {textChanged && ` · ${config.textChangedNote}`}
            </span>
          }
        >
          <Textarea
            id={`${idPrefix}-text`}
            value={rawText}
            onChange={(event) => setRawText(event.target.value)}
            className="min-h-48 resize-y font-mono text-xs leading-relaxed"
          />
        </Field>

        {error && <InlineError className="sm:col-span-2">{error}</InlineError>}
      </div>

      <DialogFooter>
        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={saving}
        >
          Cancel
        </Button>
        <Button
          onClick={() => void handleSave()}
          isPending={saving}
          pendingLabel="Saving…"
        >
          Save changes
        </Button>
      </DialogFooter>
    </>
  );
}
