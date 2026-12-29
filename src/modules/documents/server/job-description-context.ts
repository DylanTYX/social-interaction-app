import type { SupabaseClient } from "@supabase/supabase-js";

import type { UsageCollector } from "@/shared/llm/token-usage";

import {
  countJobDescriptionChunks,
  listJobDescriptionChunks,
  type RetrievedJobDescriptionChunk,
  retrieveJobDescriptionChunks,
} from "./job-description-chunks";

/** At or below this many chunks, retrieval would return the whole document. */
const SMALL_JD_CHUNK_LIMIT = 4;

export interface JobDescriptionContext {
  context: string | null;
  /** The whole document, identical every turn, so its prompt prefix caches. */
  stable: boolean;
}

/** The job-description text for one turn: whole when short, else retrieved. */
export async function loadJobDescriptionContext(input: {
  supabase: SupabaseClient;
  jobDescriptionId: string;
  query: string;
  usage?: UsageCollector;
}): Promise<JobDescriptionContext> {
  const { supabase, jobDescriptionId } = input;
  const chunkCount = await countJobDescriptionChunks(
    supabase,
    jobDescriptionId,
  );

  if (chunkCount === 0) return { context: null, stable: false };

  if (chunkCount <= SMALL_JD_CHUNK_LIMIT) {
    const chunks = await listJobDescriptionChunks(supabase, jobDescriptionId);
    return { context: chunks.join("\n\n").trim() || null, stable: true };
  }

  const retrieved = await retrieveJobDescriptionChunks(input);
  return { context: formatExcerpts(retrieved), stable: false };
}

function formatExcerpts(chunks: RetrievedJobDescriptionChunk[]): string | null {
  if (chunks.length === 0) return null;

  return chunks
    .map((chunk, index) => {
      const relevance = Math.round(chunk.similarity * 100);
      return `Excerpt ${index + 1} (relevance ${relevance}%):\n${chunk.content}`;
    })
    .join("\n\n");
}
