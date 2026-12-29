/**
 * Checks that OpenAI accepts the requests the app sends, before a model change.
 *
 *   npm run eval:models                 # the models the app uses today
 *   npm run eval:models -- --candidates # the replacements listed in models.ts
 *
 * Sends one tiny request per call site, about $0.001 in all, and exits non-zero
 * if any fails. Needs OPENAI_API_KEY. Run it before the other evals.
 */

import type { ChatCompletion } from "@/shared/llm/openai-client";

import {
  buildChecks,
  candidateModels,
  type CheckRequest,
  currentModels,
} from "./model-check";
import { hasFlag } from "../../lib/args";
import { readApiKey } from "../lib/openai";

interface Outcome {
  check: CheckRequest;
  ok: boolean;
  detail: string;
}

async function errorMessage(response: Response): Promise<string> {
  const text = await response.text().catch(() => "");
  try {
    const message = (JSON.parse(text) as { error?: { message?: string } }).error
      ?.message;
    if (message) return message.replace(/\s+/g, " ").slice(0, 160);
  } catch {
    // Not JSON: use the raw text.
  }
  return text.replace(/\s+/g, " ").slice(0, 160);
}

async function run(check: CheckRequest, apiKey: string): Promise<Outcome> {
  const response = await fetch(check.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(check.body),
  });

  if (!response.ok) {
    return {
      check,
      ok: false,
      detail: `HTTP ${response.status}: ${await errorMessage(response)}`,
    };
  }

  if (check.stream) {
    const text = await response.text();
    const sawUsage = /"usage":\s*\{/.test(text);
    return {
      check,
      ok: sawUsage,
      detail: sawUsage
        ? "streamed, usage frame received"
        : "streamed, but no usage frame came back",
    };
  }

  if (check.url.endsWith("/embeddings")) {
    return { check, ok: true, detail: "embedding returned" };
  }

  const data = (await response.json()) as ChatCompletion;
  const content = data.choices?.[0]?.message?.content ?? "";
  if (check.expectsJson) {
    try {
      JSON.parse(content);
    } catch {
      return {
        check,
        ok: false,
        detail: `accepted, but the reply is not JSON: ${JSON.stringify(content).slice(0, 80)}`,
      };
    }
  }
  const finish = data.choices?.[0]?.finish_reason ?? "?";
  return {
    check,
    ok: true,
    detail: `ok (finish_reason ${finish}, ${data.usage?.completion_tokens ?? "?"} output tokens)`,
  };
}

async function main() {
  const apiKey = readApiKey();
  if (!apiKey) return;

  const candidates = hasFlag("candidates");
  const models = candidates ? candidateModels() : currentModels();
  console.log(
    candidates
      ? "Checking the migration candidates (the models the defaults would move to)\n"
      : "Checking the models the app runs today\n",
  );

  const checks = buildChecks(models);

  // The embeddings call never depends on the model settings, so it tests the
  // key first: a rejected key is reported once instead of seven times.
  const keyTest = await run(checks[checks.length - 1], apiKey);
  if (!keyTest.ok && /HTTP 401/.test(keyTest.detail)) {
    console.error(
      `The key was rejected (${keyTest.detail}).\nFix OPENAI_API_KEY in .env.local, then run this again.`,
    );
    process.exitCode = 1;
    return;
  }

  const outcomes: Outcome[] = [];
  for (const check of checks) {
    outcomes.push(await run(check, apiKey));
  }

  for (const { check, ok, detail } of outcomes) {
    console.log(
      `${ok ? "ok  " : "FAIL"}  ${check.site.padEnd(11)} ${check.model.padEnd(24)} ${detail}`,
    );
  }

  const failed = outcomes.filter((o) => !o.ok);
  console.log(
    failed.length
      ? `\n${failed.length} of ${outcomes.length} failed. Do not switch the defaults; see the messages above.`
      : `\nAll ${outcomes.length} accepted. The quality harnesses can run.`,
  );
  if (failed.length) process.exitCode = 1;
}

void main();
