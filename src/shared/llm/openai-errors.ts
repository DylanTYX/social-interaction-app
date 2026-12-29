import { ClientVisibleError } from "@/shared/server/errors";

const UNAVAILABLE = "The interviewer is unavailable right now.";
const BUSY = "The interviewer is busy right now. Try again shortly.";

export function missingOpenAIKey(): ClientVisibleError {
  return new ClientVisibleError(
    UNAVAILABLE,
    503,
    "This deployment has no OPENAI_API_KEY. Add it to the environment the deployment runs in (Production and Preview are separate on Vercel), then redeploy.",
  );
}

/**
 * Log a failed response and map it to an error. Failures the deployment's owner
 * can fix carry a hint for them.
 */
export function openAIResponseError(
  status: number,
  body: string,
  context: { model: string; call: string },
): Error {
  console.error(
    `[openai:${context.call}]`,
    status,
    context.model,
    body.slice(0, 2_000),
  );

  if (status === 401) {
    return new ClientVisibleError(
      UNAVAILABLE,
      502,
      "OpenAI rejected this deployment's API key. Check OPENAI_API_KEY and redeploy.",
    );
  }
  if (status === 429) {
    return new ClientVisibleError(
      BUSY,
      503,
      "This deployment's OpenAI account is rate-limited or out of credit. Check the account's billing.",
    );
  }
  if (status === 403 || status === 404) {
    return new ClientVisibleError(
      UNAVAILABLE,
      502,
      `This deployment's OpenAI key cannot use the ${context.model} model.`,
    );
  }
  return new Error(`OpenAI ${context.call} request failed: ${status} ${body}`);
}
