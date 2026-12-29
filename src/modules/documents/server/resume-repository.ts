import type { SupabaseClient } from "@supabase/supabase-js";

import { countSessionsForResume } from "@/modules/sessions/server/session-repository";
import { MAX_RESUME_CHARS, MIN_RESUME_CHARS } from "@/shared/lib/input-limits";

import { DocumentInUseError } from "./document-in-use";
import { capDocumentText, createDocumentStore } from "./document-store";

export interface ResumeRecord {
  id: string;
  title: string;
  sourceType: "text";
  rawText: string;
  /** Which version of the resume this is — "PM version", "IC/backend". */
  variant: string | null;
  notes: string | null;
  /** Original length when the upload was shortened; null when stored whole. */
  truncatedFrom: number | null;
  createdAt: string;
  updatedAt: string;
}

interface ResumeRow {
  id: string;
  title: string;
  source_type: "text";
  raw_text: string;
  variant: string | null;
  notes: string | null;
  truncated_from: number | null;
  created_at: string;
  updated_at: string;
}

const store = createDocumentStore<ResumeRow, ResumeRecord>({
  table: "resumes",
  columns:
    "id, title, source_type, raw_text, variant, notes, truncated_from, created_at, updated_at",
  searchColumns: ["title", "variant"],
  fromRow: (row) => ({
    id: row.id,
    title: row.title,
    sourceType: row.source_type,
    rawText: row.raw_text,
    variant: row.variant ?? null,
    notes: row.notes ?? null,
    truncatedFrom: row.truncated_from ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }),
});

export const listResumes = store.list;
export const getResume = store.get;
export const deleteResume = store.remove;

/** The candidate's name from the first line, or a dated generic label. */
function buildResumeTitle(rawText: string): string {
  const firstLine = rawText
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  if (firstLine) {
    const candidate = firstLine.replace(/\s+/g, " ").slice(0, 80);
    // A long first line is a paragraph, not a name.
    if (candidate.length >= 2 && candidate.split(" ").length <= 8) {
      return `${candidate} · Resume`;
    }
  }
  return `Resume · ${new Date().toLocaleDateString()}`;
}

function requireResumeText(value: string): string {
  const rawText = value.trim();
  if (rawText.length < MIN_RESUME_CHARS) {
    throw new Error(`Resume must be at least ${MIN_RESUME_CHARS} characters.`);
  }
  return rawText;
}

export async function createResume(input: {
  supabase: SupabaseClient;
  userId: string;
  rawText: string;
  title?: string | null;
  variant?: string | null;
}): Promise<ResumeRecord> {
  const rawText = requireResumeText(input.rawText);

  return store.insert(input.supabase, {
    user_id: input.userId,
    title: input.title?.trim().slice(0, 120) || buildResumeTitle(rawText),
    variant: input.variant?.trim().slice(0, 120) || null,
    ...capDocumentText(rawText, MAX_RESUME_CHARS),
    source_type: "text",
  });
}

/** Edit a saved resume. New text leaves the title alone. */
export async function updateResume(
  supabase: SupabaseClient,
  id: string,
  patch: {
    title?: string;
    variant?: string | null;
    notes?: string | null;
    /** Refused while an interview using this resume is in progress. */
    rawText?: string;
  },
): Promise<ResumeRecord | null> {
  const values: Record<string, string | number | null> = {};

  if (patch.rawText !== undefined) {
    const rawText = requireResumeText(patch.rawText);

    const inProgress = await countSessionsForResume(supabase, id, {
      status: "in_progress",
    });
    if (inProgress > 0) throw new DocumentInUseError(inProgress, "resume");

    Object.assign(values, capDocumentText(rawText, MAX_RESUME_CHARS));
  }

  if (patch.title !== undefined) {
    values.title = patch.title.trim().slice(0, 120);
  }
  if (patch.variant !== undefined) {
    values.variant = patch.variant?.trim() || null;
  }
  if (patch.notes !== undefined) values.notes = patch.notes?.trim() || null;

  return store.update(supabase, id, values);
}

/** The candidate's own words, unaltered, for the interviewer prompt. */
export function formatResumeForPrompt(
  resume: Pick<ResumeRecord, "rawText"> | null,
): string | null {
  const text = resume?.rawText.trim();
  if (!text) return null;
  return text.length > MAX_RESUME_CHARS
    ? `${text.slice(0, MAX_RESUME_CHARS)}\n…(resume truncated)`
    : text;
}
