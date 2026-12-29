"use client";

import { useRef, useState } from "react";

import type { DocumentUsage } from "@/modules/documents/domain/document-usage";

import type { DocumentLibrary } from "./use-document-library";

/** The confirm-then-delete flow of a document library. */
export function useDocumentDeletion({
  countUsage,
  remove,
}: Pick<DocumentLibrary<never>, "countUsage" | "remove">) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  /** Undefined while the count is loading, null when it could not be read. */
  const [usage, setUsage] = useState<DocumentUsage | null | undefined>();
  /** The row being animated out. */
  const [exitingId, setExitingId] = useState<string | null>(null);
  // Discards a count that arrives after the dialog moved to another document.
  const requestRef = useRef(0);

  const request = (id: string) => {
    const requestId = ++requestRef.current;
    setPendingId(id);
    setUsage(undefined);
    void countUsage(id).then((count) => {
      if (requestRef.current === requestId) setUsage(count);
    });
  };

  const cancel = () => {
    setPendingId(null);
    setUsage(undefined);
  };

  const confirm = async () => {
    setPendingId(null);
    if (!pendingId) return;
    setExitingId(pendingId);
    const removed = await remove(pendingId);
    if (!removed) setExitingId(null);
  };

  return { pendingId, usage, exitingId, request, cancel, confirm };
}
