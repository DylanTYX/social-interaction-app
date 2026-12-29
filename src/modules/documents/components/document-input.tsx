"use client";

import { Upload } from "lucide-react";
import { type DragEvent, type ReactNode, useRef, useState } from "react";

import {
  TextComposer,
  TextComposerFooter,
  TextComposerInput,
} from "@/shared/components/text-composer";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

/**
 * One surface for getting a document in: paste it, drop a PDF on it, or pick a
 * PDF with the button in its footer.
 */
export function DocumentInput({
  id,
  value,
  onChange,
  placeholder,
  onFile,
  onReject,
  busy = false,
  footer,
  actions,
  "aria-describedby": describedBy,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  onFile: (file: File) => void;
  /** Called with a message when a dropped file is not a PDF. */
  onReject?: (message: string) => void;
  busy?: boolean;
  /** Left side of the footer. */
  footer?: ReactNode;
  /** Right side of the footer, after the upload button: the save button. */
  actions?: ReactNode;
  "aria-describedby"?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Counted, because crossing a child fires leave and enter on the frame.
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);

  const accept = (file: File | undefined) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      onReject?.("Only PDF files can be uploaded. Paste the text instead.");
      return;
    }
    onFile(file);
  };

  const hasFiles = (event: DragEvent) =>
    Array.from(event.dataTransfer?.types ?? []).includes("Files");

  return (
    <TextComposer
      onDragEnter={(event) => {
        if (!hasFiles(event) || busy) return;
        event.preventDefault();
        dragDepth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (!hasFiles(event) || busy) return;
        event.preventDefault();
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        if (!hasFiles(event) || busy) return;
        event.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        accept(event.dataTransfer.files?.[0]);
      }}
      className={cn(
        "relative",
        dragging && "border-primary ring-[3px] ring-primary-muted",
      )}
    >
      <TextComposerInput
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={busy}
        aria-describedby={describedBy}
        className="field-sizing-fixed min-h-44 resize-y"
      />

      <TextComposerFooter className="flex-wrap gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {footer}
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              // So that picking the same file again still fires a change.
              event.target.value = "";
              accept(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            isPending={busy}
            pendingLabel="Uploading…"
            onClick={() => inputRef.current?.click()}
          >
            <Upload />
            Upload PDF
          </Button>
          {actions}
        </div>
      </TextComposerFooter>

      {dragging && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-primary-subtle/90 text-sm font-medium text-primary"
          aria-hidden
        >
          Drop the PDF to upload it
        </div>
      )}
    </TextComposer>
  );
}
