type ReasoningEffort = "minimal" | "low" | "medium" | "high";

type ModelGeneration = "classic" | "gpt-5" | "current";

/**
 * Hidden reasoning counts against `max_completion_tokens`, so a cap sized for
 * the visible answer alone would truncate it.
 */
const REASONING_HEADROOM_TOKENS = 1024;

export function modelGeneration(model: string): ModelGeneration {
  if (/^(gpt-5\.\d|gpt-6)/.test(model)) return "current";
  if (/^(gpt-5|o\d)/.test(model)) return "gpt-5";
  return "classic";
}

/**
 * The major generation a model belongs to — "gpt-4" for gpt-4o-mini, "gpt-5"
 * for gpt-5-mini and gpt-5.6-luna, "gpt-6" for gpt-6-luna.
 */
export function modelFamily(model: string): string {
  return /^(gpt-\d+|o\d)/.exec(model)?.[1] ?? model;
}

/** gpt-6-astra and gpt-6.1-* return 400 on `reasoning_effort: "none"`. */
function acceptsNoReasoning(model: string): boolean {
  return !/^(gpt-6-astra|gpt-6\.\d)/.test(model);
}

/** Sampling parameters for whichever model generation is being called. */
export function completionParams(
  model: string,
  options: {
    /**
     * Honoured by classic models, and by the current generation when its
     * reasoning is off; the gpt-5 generation rejects it outright.
     */
    temperature: number;
    /** Visible-output budget. */
    maxTokens: number;
    /** Used only by reasoning models. */
    reasoningEffort?: ReasoningEffort;
  },
): Record<string, unknown> {
  const effort = options.reasoningEffort ?? "minimal";

  switch (modelGeneration(model)) {
    case "classic":
      return {
        temperature: options.temperature,
        max_tokens: options.maxTokens,
      };
    case "gpt-5":
      return {
        max_completion_tokens:
          options.maxTokens +
          (effort === "minimal" ? 0 : REASONING_HEADROOM_TOKENS),
        reasoning_effort: effort,
      };
    case "current":
      if (effort === "minimal") {
        if (acceptsNoReasoning(model)) {
          return {
            temperature: options.temperature,
            max_completion_tokens: options.maxTokens,
            reasoning_effort: "none",
          };
        }
        return {
          max_completion_tokens: options.maxTokens + REASONING_HEADROOM_TOKENS,
          reasoning_effort: "low",
        };
      }
      return {
        max_completion_tokens: options.maxTokens + REASONING_HEADROOM_TOKENS,
        reasoning_effort: effort,
      };
  }
}
