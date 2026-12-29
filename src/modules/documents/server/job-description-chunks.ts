import type { SupabaseClient } from "@supabase/supabase-js";

import {
  chunkJobDescription,
  type JobDescriptionChunk,
} from "@/modules/documents/domain/jd-chunking";
import { createEmbedding, createEmbeddings } from "@/shared/llm/embeddings";
import type { UsageCollector } from "@/shared/llm/token-usage";

const TABLE = "job_description_chunks";

/** Chunks retrieved per turn from a job description too long to send whole. */
const MATCH_COUNT = 4;

/** Cosine similarity below which a chunk is not worth the tokens. */
const MIN_SIMILARITY = 0.3;

export interface RetrievedJobDescriptionChunk {
  content: string;
  similarity: number;
}

export function splitJobDescription(rawText: string): JobDescriptionChunk[] {
  const chunks = chunkJobDescription(rawText);
  if (chunks.length === 0) {
    throw new Error("Unable to extract usable text from the job description.");
  }
  return chunks;
}

/** Embed each chunk and shape the rows to store. */
export async function buildChunkRows(input: {
  userId: string;
  jobDescriptionId: string;
  chunks: JobDescriptionChunk[];
  usage?: UsageCollector;
}) {
  const embeddings = await createEmbeddings(
    input.chunks.map((chunk) => chunk.content),
    input.usage,
  );
  return input.chunks.map((chunk, index) => ({
    user_id: input.userId,
    job_description_id: input.jobDescriptionId,
    chunk_index: index,
    content: chunk.content,
    token_estimate: chunk.tokenEstimate,
    embedding: embeddings[index],
  }));
}

export function insertChunkRows(
  supabase: SupabaseClient,
  rows: Awaited<ReturnType<typeof buildChunkRows>>,
) {
  return supabase.from(TABLE).insert(rows);
}

export async function replaceJobDescriptionChunks(input: {
  supabase: SupabaseClient;
  userId: string;
  jobDescriptionId: string;
  rawText: string;
  usage?: UsageCollector;
}): Promise<void> {
  // Embedded before the delete, so a failed call leaves the old index in place.
  const rows = await buildChunkRows({
    ...input,
    chunks: splitJobDescription(input.rawText),
  });

  const { error: deleteError } = await input.supabase
    .from(TABLE)
    .delete()
    .eq("job_description_id", input.jobDescriptionId);
  if (deleteError) throw deleteError;

  const { error: insertError } = await insertChunkRows(input.supabase, rows);
  if (insertError) {
    throw new Error(
      "The job description text was saved but its search index could not be rebuilt. Edit and save it again to restore it.",
    );
  }
}

export async function countJobDescriptionChunks(
  supabase: SupabaseClient,
  jobDescriptionId: string,
): Promise<number> {
  const { count, error } = await supabase
    .from(TABLE)
    .select("id", { count: "exact", head: true })
    .eq("job_description_id", jobDescriptionId);

  if (error) throw error;
  return count ?? 0;
}

/** Every chunk of a job description, in document order. */
export async function listJobDescriptionChunks(
  supabase: SupabaseClient,
  jobDescriptionId: string,
): Promise<string[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("content, chunk_index")
    .eq("job_description_id", jobDescriptionId)
    .order("chunk_index", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as Array<{ content: string }>).map((r) => r.content);
}

/** The chunks closest to `query`, or the single best when none is close. */
export async function retrieveJobDescriptionChunks(input: {
  supabase: SupabaseClient;
  jobDescriptionId: string;
  query: string;
  usage?: UsageCollector;
}): Promise<RetrievedJobDescriptionChunk[]> {
  const query = input.query.trim();
  if (!query) return [];

  const embedding = await createEmbedding(query, input.usage);
  const { data, error } = await input.supabase.rpc(
    "match_job_description_chunks",
    {
      query_embedding: embedding,
      match_count: MATCH_COUNT,
      filter_job_description_id: input.jobDescriptionId,
    },
  );
  if (error) throw error;

  const chunks = (data ?? []) as RetrievedJobDescriptionChunk[];
  const relevant = chunks.filter((chunk) => chunk.similarity >= MIN_SIMILARITY);
  return relevant.length > 0 ? relevant : chunks.slice(0, 1);
}
