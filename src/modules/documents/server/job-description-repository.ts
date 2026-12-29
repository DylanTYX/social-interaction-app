import type { SupabaseClient } from "@supabase/supabase-js";

import { buildJobDescriptionTitle } from "@/modules/documents/domain/jd-chunking";
import { countSessionsForJobDescription } from "@/modules/sessions/server/session-repository";
import {
  MAX_JOB_DESCRIPTION_CHARS,
  MIN_JOB_DESCRIPTION_CHARS,
} from "@/shared/lib/input-limits";
import type { UsageCollector } from "@/shared/llm/token-usage";

import { DocumentInUseError } from "./document-in-use";
import { capDocumentText, createDocumentStore } from "./document-store";
import {
  buildChunkRows,
  insertChunkRows,
  replaceJobDescriptionChunks,
  splitJobDescription,
} from "./job-description-chunks";

export interface JobDescriptionRecord {
  id: string;
  title: string;
  roleTitle: string | null;
  company: string | null;
  sourceUrl: string | null;
  notes: string | null;
  /** Original length when the upload was shortened; null when stored whole. */
  truncatedFrom: number | null;
  sourceType: "text";
  rawText: string;
  createdAt: string;
  updatedAt: string;
}

interface JobDescriptionRow {
  id: string;
  title: string;
  role_title: string | null;
  company: string | null;
  source_url: string | null;
  notes: string | null;
  truncated_from: number | null;
  source_type: "text";
  raw_text: string;
  created_at: string;
  updated_at: string;
}

const store = createDocumentStore<JobDescriptionRow, JobDescriptionRecord>({
  table: "job_descriptions",
  columns:
    "id, title, role_title, company, source_url, notes, truncated_from, source_type, raw_text, created_at, updated_at",
  searchColumns: ["title", "role_title", "company"],
  fromRow: (row) => ({
    id: row.id,
    title: row.title,
    roleTitle: row.role_title,
    company: row.company,
    sourceUrl: row.source_url,
    notes: row.notes,
    truncatedFrom: row.truncated_from ?? null,
    sourceType: row.source_type,
    rawText: row.raw_text,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }),
});

export const listJobDescriptions = store.list;
export const getJobDescription = store.get;
/** Its chunks go with it, by foreign key. */
export const deleteJobDescription = store.remove;

function requireJobDescriptionText(value: string): string {
  const rawText = value.trim();
  if (rawText.length < MIN_JOB_DESCRIPTION_CHARS) {
    throw new Error(
      `Job description must be at least ${MIN_JOB_DESCRIPTION_CHARS} characters.`,
    );
  }
  return rawText;
}

export async function createJobDescription(input: {
  supabase: SupabaseClient;
  userId: string;
  rawText: string;
  roleTitle?: string | null;
  company?: string | null;
  sourceUrl?: string | null;
  usage?: UsageCollector;
}): Promise<JobDescriptionRecord> {
  const { supabase, userId, usage } = input;
  const text = capDocumentText(
    requireJobDescriptionText(input.rawText),
    MAX_JOB_DESCRIPTION_CHARS,
  );
  const chunks = splitJobDescription(text.raw_text);

  const jobDescription = await store.insert(supabase, {
    user_id: userId,
    title: buildJobDescriptionTitle({
      roleTitle: input.roleTitle,
      company: input.company,
      rawText: text.raw_text,
    }),
    role_title: input.roleTitle?.trim() || null,
    company: input.company?.trim() || null,
    source_url: input.sourceUrl?.trim() || null,
    ...text,
    source_type: "text",
  });

  // PostgREST offers no transaction, so a failed index removes the row by hand.
  try {
    const rows = await buildChunkRows({
      userId,
      jobDescriptionId: jobDescription.id,
      chunks,
      usage,
    });
    const { error } = await insertChunkRows(supabase, rows);
    if (error) throw error;
  } catch (error) {
    await supabase
      .from("job_descriptions")
      .delete()
      .eq("id", jobDescription.id);
    throw error;
  }

  return jobDescription;
}

/** Edit a job description. New text leaves the title alone. */
export async function updateJobDescription(
  supabase: SupabaseClient,
  id: string,
  patch: {
    title?: string;
    roleTitle?: string | null;
    company?: string | null;
    sourceUrl?: string | null;
    notes?: string | null;
    /** Requires `userId`; refused while an interview is in progress. */
    rawText?: string;
  },
  options: { userId?: string; usage?: UsageCollector } = {},
): Promise<JobDescriptionRecord | null> {
  if (patch.rawText !== undefined) {
    const rawText = requireJobDescriptionText(patch.rawText);
    if (!options.userId) {
      throw new Error("A user is required to re-index a job description.");
    }

    const inProgress = await countSessionsForJobDescription(supabase, id, {
      status: "in_progress",
    });
    if (inProgress > 0) {
      throw new DocumentInUseError(inProgress, "job description");
    }

    // The text lands first: if the re-index then fails, saving again fixes it.
    const { error } = await supabase
      .from("job_descriptions")
      .update({ raw_text: rawText })
      .eq("id", id);
    if (error) throw error;

    await replaceJobDescriptionChunks({
      supabase,
      userId: options.userId,
      jobDescriptionId: id,
      rawText,
      usage: options.usage,
    });
  }

  const values: Record<string, string | null> = {};
  if (patch.title !== undefined) values.title = patch.title.trim();
  if (patch.roleTitle !== undefined) {
    values.role_title = patch.roleTitle?.trim() || null;
  }
  if (patch.company !== undefined) {
    values.company = patch.company?.trim() || null;
  }
  if (patch.sourceUrl !== undefined) {
    values.source_url = patch.sourceUrl?.trim() || null;
  }
  if (patch.notes !== undefined) values.notes = patch.notes?.trim() || null;

  return store.update(supabase, id, values);
}
