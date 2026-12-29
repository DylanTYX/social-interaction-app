import type { SupabaseClient } from "@supabase/supabase-js";

/** Logical call sites, so a turn can be costed by component. */
export type LlmCallSite =
  "interviewer" | "analyzer" | "summary" | "embedding" | "coach" | "jd-clean";

/** The shape OpenAI returns on both chat completions and embeddings. */
export interface OpenAIUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  prompt_tokens_details?: { cached_tokens?: number };
}

export interface UsageRecord {
  callSite: LlmCallSite;
  model: string;
  promptTokens: number;
  completionTokens: number;
  cachedTokens: number;
}

function toInt(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : 0;
}

export class UsageCollector {
  private records: UsageRecord[] = [];

  record(
    callSite: LlmCallSite,
    model: string,
    usage: OpenAIUsage | null | undefined,
  ): void {
    if (!usage) return;
    this.records.push({
      callSite,
      model,
      promptTokens: toInt(usage.prompt_tokens),
      completionTokens: toInt(usage.completion_tokens),
      cachedTokens: toInt(usage.prompt_tokens_details?.cached_tokens),
    });
  }

  all(): readonly UsageRecord[] {
    return this.records;
  }

  /**
   * Write the batch in one insert, best-effort. Rows carry no user id because
   * `record_llm_usage` attributes them to the signed-in user itself.
   */
  async flush(
    supabase: SupabaseClient,
    context: { sessionId?: string | null } = {},
  ): Promise<void> {
    if (this.records.length === 0) return;

    const rows = this.records.map((r) => ({
      session_id: context.sessionId ?? null,
      call_site: r.callSite,
      model: r.model,
      prompt_tokens: r.promptTokens,
      completion_tokens: r.completionTokens,
      cached_tokens: r.cachedTokens,
    }));

    this.records = [];

    try {
      const { error } = await supabase.rpc("record_llm_usage", {
        p_rows: rows,
      });
      if (error) {
        console.warn("[token-usage] insert failed:", error.message);
      }
    } catch (error) {
      console.warn("[token-usage] insert threw:", error);
    }
  }
}
