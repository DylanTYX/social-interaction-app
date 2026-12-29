import { EMBEDDING_MODEL } from "./models";
import { requestOpenAI } from "./openai-client";
import type { OpenAIUsage, UsageCollector } from "./token-usage";

/** Matches the `vector` columns in the database. */
const EMBEDDING_DIMENSIONS = 1536;

const UNEXPECTED_SHAPE = "Embedding response had an unexpected shape.";

export async function createEmbeddings(
  inputs: string[],
  usage?: UsageCollector,
): Promise<number[][]> {
  if (inputs.length === 0) return [];

  const response = await requestOpenAI("embeddings", "embedding", {
    model: EMBEDDING_MODEL,
    input: inputs,
  });
  const data = (await response.json()) as {
    data?: Array<{ embedding?: number[] }>;
    usage?: OpenAIUsage;
  };
  usage?.record("embedding", EMBEDDING_MODEL, data.usage);

  const embeddings = data.data?.map((item) => item.embedding ?? []) ?? [];
  if (
    embeddings.length !== inputs.length ||
    embeddings.some((embedding) => embedding.length !== EMBEDDING_DIMENSIONS)
  ) {
    throw new Error(UNEXPECTED_SHAPE);
  }

  return embeddings;
}

export async function createEmbedding(
  input: string,
  usage?: UsageCollector,
): Promise<number[]> {
  const [embedding] = await createEmbeddings([input], usage);
  if (!embedding) throw new Error(UNEXPECTED_SHAPE);
  return embedding;
}
