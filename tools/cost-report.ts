/**
 * Prices the token use recorded in `llm_usage`.
 *
 *   npm run cost-report                  # everything recorded
 *   npm run cost-report -- --since=7d    # last 7 days
 *   npm run cost-report -- --session=<id>
 *   npm run cost-report -- --json
 *
 * Read-only. Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY: the
 * service role sees every user's rows, which row-level security would hide.
 */

import { createClient } from "@supabase/supabase-js";

import {
  formatExactUsd,
  PRICING_CHECKED_ON,
  summariseCost,
} from "@/modules/usage/domain/pricing";
import type { LlmCallSite, UsageRecord } from "@/shared/llm/token-usage";

import { flagValue, hasFlag } from "./lib/args";

interface UsageRow {
  call_site: LlmCallSite;
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  cached_tokens: number;
  session_id: string | null;
  created_at: string;
}

function toRecord(row: UsageRow): UsageRecord {
  return {
    callSite: row.call_site,
    model: row.model,
    promptTokens: row.prompt_tokens ?? 0,
    completionTokens: row.completion_tokens ?? 0,
    cachedTokens: row.cached_tokens ?? 0,
  };
}

/** `--since` takes a number of days ("7d") or an ISO date. */
function sinceDate(since: string | undefined): string | null {
  if (!since) return null;
  const days = Number(since.replace(/d$/, ""));
  return Number.isFinite(days)
    ? new Date(Date.now() - days * 86_400_000).toISOString()
    : since;
}

function groupBy<K extends keyof UsageRecord>(
  records: UsageRecord[],
  key: K,
): Map<UsageRecord[K], UsageRecord[]> {
  const groups = new Map<UsageRecord[K], UsageRecord[]>();
  for (const record of records) {
    const group = groups.get(record[key]) ?? [];
    group.push(record);
    groups.set(record[key], group);
  }
  return groups;
}

/** The matching rows, or null after reporting why they could not be read. */
async function fetchRows(
  since: string | null,
  session: string | undefined,
): Promise<UsageRow[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    const missing = [
      !url && "NEXT_PUBLIC_SUPABASE_URL",
      !serviceKey && "SUPABASE_SERVICE_ROLE_KEY",
    ].filter(Boolean);
    console.error(`Missing or empty in .env.local: ${missing.join(", ")}`);
    console.error(
      "  Supabase dashboard -> Project Settings -> API -> service_role key.",
    );
    console.error(
      "  It bypasses RLS, so keep it server-side only and never commit it.",
    );
    return null;
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });

  let query = supabase
    .from("llm_usage")
    .select(
      "call_site, model, prompt_tokens, completion_tokens, cached_tokens, session_id, created_at",
    )
    .order("created_at", { ascending: true });

  if (since) query = query.gte("created_at", since);
  if (session) query = query.eq("session_id", session);

  const { data, error } = await query;
  if (error) {
    console.error(`Query failed: ${error.message}`);
    if (error.message.includes("does not exist")) {
      console.error(
        "  `llm_usage` is missing — run the files in supabase/migrations, in order.",
      );
    }
    return null;
  }
  return data as UsageRow[];
}

function summariseRows(rows: UsageRow[]) {
  const records = rows.map(toRecord);
  const bySite = [...groupBy(records, "callSite")]
    .map(([callSite, group]) => {
      const summary = summariseCost(group);
      return {
        callSite,
        calls: group.length,
        avgPrompt: summary.promptTokens / group.length,
        avgCached: summary.cachedTokens / group.length,
        avgCompletion: summary.completionTokens / group.length,
        totalUsd: summary.totalUsd,
        cacheHitRate: summary.cacheHitRate,
      };
    })
    .sort((a, b) => b.totalUsd - a.totalUsd);

  return {
    records,
    sessions: new Set(rows.map((row) => row.session_id).filter(Boolean)).size,
    overall: summariseCost(records),
    bySite,
  };
}

type Report = ReturnType<typeof summariseRows>;

const pad = (value: string | number, width: number) =>
  String(value).padStart(width);

function printCallSites({ records, sessions, bySite }: Report) {
  console.log(`\n${records.length} calls across ${sessions} sessions`);
  console.log(
    `Prices checked ${PRICING_CHECKED_ON} — re-check before quoting.\n`,
  );

  console.log(
    "call site       calls   avg in  avg cached  avg out       cost   cache",
  );
  console.log("-".repeat(72));
  for (const row of bySite) {
    console.log(
      [
        row.callSite.padEnd(14),
        pad(row.calls, 6),
        pad(row.avgPrompt.toFixed(0), 8),
        pad(row.avgCached.toFixed(0), 12),
        pad(row.avgCompletion.toFixed(0), 9),
        pad(formatExactUsd(row.totalUsd), 11),
        pad(`${(row.cacheHitRate * 100).toFixed(0)}%`, 8),
      ].join(""),
    );
  }
}

function printTotals({ sessions, overall, bySite }: Report) {
  const interviewerCalls =
    bySite.find((row) => row.callSite === "interviewer")?.calls ?? 0;

  console.log(`\n--- totals ---`);
  console.log(
    `Tokens             ${overall.promptTokens} in / ${overall.completionTokens} out`,
  );
  console.log(
    `Cached             ${overall.cachedTokens} (${(overall.cacheHitRate * 100).toFixed(1)}% of input)`,
  );
  console.log(`Cost               ${formatExactUsd(overall.totalUsd)}`);
  if (sessions > 0) {
    console.log(
      `  per session      ${formatExactUsd(overall.totalUsd / sessions)}`,
    );
  }
  if (interviewerCalls > 0) {
    console.log(
      `  per turn         ${formatExactUsd(overall.totalUsd / interviewerCalls)}  (${interviewerCalls} interviewer calls)`,
    );
  }
}

function printCaching({ overall }: Report) {
  console.log(`\n--- what caching saved ---`);
  console.log(`Billed             ${formatExactUsd(overall.totalUsd)}`);
  console.log(
    `Without caching    ${formatExactUsd(overall.withoutCachingUsd)}`,
  );
  console.log(
    `Saved              ${formatExactUsd(overall.savedByCachingUsd)}`,
  );

  if (overall.cachedTokens === 0) {
    console.log(
      [
        "",
        "  Zero cached tokens. This is the predicted result, not a failure:",
        "  OpenAI only caches prefixes of 1,024+ tokens, and the interviewer's",
        "  stable prefix on a bare session is ~590. Attach a job description or",
        "  a resume and it clears the floor. Compare with --session=<id> either way.",
      ].join("\n"),
    );
  }
}

function printModels({ records, overall }: Report) {
  if (overall.unpricedModels.length) {
    console.log(
      `\nUnpriced models: ${overall.unpricedModels.join(", ")} — add them to src/modules/usage/domain/pricing.ts.`,
    );
  }

  const models = groupBy(records, "model");
  if (models.size < 2) return;
  console.log(`\n--- by model ---`);
  for (const [model, group] of models) {
    console.log(
      `  ${model.padEnd(26)} ${pad(group.length, 5)} calls  ${formatExactUsd(summariseCost(group).totalUsd)}`,
    );
  }
}

async function main() {
  const rows = await fetchRows(
    sinceDate(flagValue("since")),
    flagValue("session"),
  );
  if (!rows) {
    process.exitCode = 1;
    return;
  }
  if (rows.length === 0) {
    console.log(
      "No usage recorded yet. Run an interview first — every model call writes a row.",
    );
    return;
  }

  const report = summariseRows(rows);
  if (hasFlag("json")) {
    const { sessions, overall, bySite } = report;
    console.log(
      JSON.stringify(
        {
          pricingCheckedOn: PRICING_CHECKED_ON,
          rows: rows.length,
          sessions,
          overall,
          bySite,
        },
        null,
        2,
      ),
    );
    return;
  }

  printCallSites(report);
  printTotals(report);
  printCaching(report);
  printModels(report);
}

void main();
