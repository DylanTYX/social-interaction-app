import {
  applyCoverage,
  COMPETENCIES,
  type CompetencyCoverage,
  cosineSimilarity,
} from "@/modules/assessment/domain/competencies";
import { createEmbeddings } from "@/shared/llm/embeddings";
import type { UsageCollector } from "@/shared/llm/token-usage";

/** The probes never change, so they are embedded once per server process. */
let cache: Promise<number[][]> | null = null;

function getCompetencyEmbeddings(usage?: UsageCollector): Promise<number[][]> {
  if (!cache) {
    cache = createEmbeddings(
      COMPETENCIES.map((c) => c.probe),
      usage,
    ).catch((error) => {
      // A failed batch must not be cached.
      cache = null;
      throw error;
    });
  }
  return cache;
}

/**
 * Score a question against every competency and fold the result into the
 * running coverage.
 */
export async function updateCoverageForQuestion(
  coverage: CompetencyCoverage,
  question: string,
  usage?: UsageCollector,
): Promise<CompetencyCoverage> {
  const text = question.trim();
  if (!text) return coverage;

  try {
    const [probeVectors, [questionVector]] = await Promise.all([
      getCompetencyEmbeddings(usage),
      createEmbeddings([text], usage),
    ]);

    if (!questionVector) return coverage;

    const similarities = COMPETENCIES.map((competency, index) => ({
      id: competency.id,
      similarity: cosineSimilarity(questionVector, probeVectors[index] ?? []),
    }));

    return applyCoverage(coverage, similarities);
  } catch (error) {
    console.warn("[competency-matching] scoring failed:", error);
    return coverage;
  }
}
