"use client";

import { useCallback } from "react";

import type { DocumentUsage } from "@/modules/documents/domain/document-usage";
import { useLibraryList } from "@/shared/hooks/use-library-list";
import { readJson } from "@/shared/lib/fetch-json";
import {
  GENERIC_ERROR_MESSAGE,
  toUserMessage,
} from "@/shared/lib/user-facing-error";

/**
 * A saved document. `TField` names the optional text fields that only this kind
 * of document has.
 */
export type StoredDocument<TField extends string> = {
  id: string;
  title: string;
  notes: string | null;
  rawText: string;
  /** Original length when the upload was shortened; null when stored whole. */
  truncatedFrom: number | null;
  createdAt: string;
  updatedAt: string;
} & Record<TField, string | null>;

export type DocumentPatch<TField extends string> = {
  title: string;
  notes: string | null;
  /** Sent only when changed: the server refuses it while an interview uses it. */
  rawText?: string;
} & Record<TField, string | null>;

export interface DocumentLibrary<TField extends string> {
  items: StoredDocument<TField>[];
  status: "loading" | "ready" | "error";
  error: string | null;
  refresh: () => Promise<void>;
  uploadText: (
    input: { rawText: string } & Record<TField, string | null>,
  ) => Promise<StoredDocument<TField> | null>;
  uploadPdf: (
    file: File,
    fields: Record<TField, string | null>,
  ) => Promise<StoredDocument<TField> | null>;
  /** Rejects on failure, so the edit dialog can show why beside the field. */
  update: (id: string, patch: DocumentPatch<TField>) => Promise<void>;
  remove: (id: string) => Promise<boolean>;
  /** Null when the count could not be read. */
  countUsage: (id: string) => Promise<DocumentUsage | null>;
}

/** Must be a module-level constant: its identity decides when to refetch. */
export interface DocumentLibraryConfig {
  endpoint: string;
  /** Response keys for the list and for one document. */
  listKey: string;
  itemKey: string;
  /** Lower case, for messages: "job description". */
  noun: string;
}

/** The saved documents of one kind, and everything the user can do to them. */
export function useDocumentLibrary<TField extends string>(
  { endpoint, listKey, itemKey, noun }: DocumentLibraryConfig,
  query?: string,
): DocumentLibrary<TField> {
  type Item = StoredDocument<TField>;

  const load = useCallback(async () => {
    // The route's own default is 20, fewer than a library can hold.
    const params = new URLSearchParams({ limit: "50" });
    if (query?.trim()) params.set("query", query.trim());
    const response = await fetch(`${endpoint}?${params}`, {
      cache: "no-store",
    });
    const payload =
      await readJson<Record<string, Item[] | undefined>>(response);
    return payload[listKey] ?? [];
  }, [endpoint, listKey, query]);

  const { items, status, error, refresh, setItems, setError } = useLibraryList(
    load,
    GENERIC_ERROR_MESSAGE,
  );

  const readItem = useCallback(
    async (response: Response) => {
      const payload =
        await readJson<Record<string, Item | undefined>>(response);
      const item = payload[itemKey];
      if (!item) throw new Error(`Server returned no ${noun}.`);
      return item;
    },
    [itemKey, noun],
  );

  const create = useCallback(
    async (init: RequestInit, failureMessage: string) => {
      try {
        const item = await readItem(
          await fetch(endpoint, { method: "POST", ...init }),
        );
        setError(null);
        setItems((current) => [item, ...current]);
        return item;
      } catch (err) {
        setError(toUserMessage(err, failureMessage));
        return null;
      }
    },
    [endpoint, readItem, setItems, setError],
  );

  const uploadText = useCallback<DocumentLibrary<TField>["uploadText"]>(
    (input) =>
      create(
        {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        },
        `Couldn't save the ${noun}. Try again.`,
      ),
    [create, noun],
  );

  const uploadPdf = useCallback<DocumentLibrary<TField>["uploadPdf"]>(
    (file, fields) => {
      const body = new FormData();
      body.append("file", file);
      for (const [name, value] of Object.entries<string | null>(fields)) {
        if (value) body.append(name, value);
      }
      return create({ body }, "Couldn't read that PDF. Try again.");
    },
    [create],
  );

  const update = useCallback<DocumentLibrary<TField>["update"]>(
    async (id, patch) => {
      const updated = await readItem(
        await fetch(`${endpoint}/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }),
      );
      setItems((current) =>
        current.map((item) => (item.id === id ? updated : item)),
      );
    },
    [endpoint, readItem, setItems],
  );

  const remove = useCallback<DocumentLibrary<TField>["remove"]>(
    async (id) => {
      try {
        await readJson(await fetch(`${endpoint}/${id}`, { method: "DELETE" }));
        setItems((current) => current.filter((item) => item.id !== id));
        return true;
      } catch (err) {
        setError(toUserMessage(err, `Couldn't delete the ${noun}. Try again.`));
        return false;
      }
    },
    [endpoint, noun, setItems, setError],
  );

  const countUsage = useCallback<DocumentLibrary<TField>["countUsage"]>(
    async (id) => {
      try {
        const response = await fetch(`${endpoint}/${id}/usage`, {
          cache: "no-store",
        });
        if (!response.ok) return null;
        const { inProgress, completed } =
          (await response.json()) as Partial<DocumentUsage>;
        return typeof inProgress === "number" && typeof completed === "number"
          ? { inProgress, completed }
          : null;
      } catch {
        return null;
      }
    },
    [endpoint],
  );

  return {
    items,
    status,
    error,
    refresh,
    uploadText,
    uploadPdf,
    update,
    remove,
    countUsage,
  };
}
