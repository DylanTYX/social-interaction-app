import type { SupabaseClient } from "@supabase/supabase-js";

import {
  type JobDescriptionContext,
  loadJobDescriptionContext,
} from "@/modules/documents/server/job-description-context";
import {
  formatResumeForPrompt,
  getResume,
} from "@/modules/documents/server/resume-repository";
import type { SessionRecord } from "@/modules/sessions/server/session-record";
import type { UsageCollector } from "@/shared/llm/token-usage";

import { RETRIEVAL_DEADLINE_MS, withDeadline } from "./turn-deadlines";

const NO_JOB_CONTEXT: JobDescriptionContext = { context: null, stable: false };

/**
 * The job description and resume for this turn. Either can be missing, slow or
 * broken without failing the turn.
 */
export async function loadTurnDocuments(input: {
  supabase: SupabaseClient;
  session: SessionRecord;
  query: string;
  usage: UsageCollector;
}): Promise<{ jobDescription: JobDescriptionContext; resume: string | null }> {
  const [jobDescription, resume] = await Promise.all([
    loadJobContext(input),
    loadResume(input),
  ]);
  return { jobDescription, resume };
}

async function loadJobContext(input: {
  supabase: SupabaseClient;
  session: SessionRecord;
  query: string;
  usage: UsageCollector;
}): Promise<JobDescriptionContext> {
  const { jobDescriptionId } = input.session;
  if (!jobDescriptionId) return NO_JOB_CONTEXT;

  try {
    const loaded = await withDeadline(
      loadJobDescriptionContext({
        supabase: input.supabase,
        jobDescriptionId,
        query: input.query,
        usage: input.usage,
      }),
      RETRIEVAL_DEADLINE_MS,
    );
    if (loaded) return loaded;

    console.warn(
      `[chat] job-description retrieval missed its ${RETRIEVAL_DEADLINE_MS}ms deadline; continuing without job context`,
    );
  } catch (error) {
    console.warn(
      "[chat] job-description retrieval failed; continuing without job context:",
      error instanceof Error ? error.name : "unknown",
    );
  }
  return NO_JOB_CONTEXT;
}

async function loadResume(input: {
  supabase: SupabaseClient;
  session: SessionRecord;
}): Promise<string | null> {
  const { resumeId } = input.session;
  if (!resumeId) return null;

  try {
    return formatResumeForPrompt(await getResume(input.supabase, resumeId));
  } catch (error) {
    console.warn(
      "[chat] resume read failed; continuing without the resume:",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
}
