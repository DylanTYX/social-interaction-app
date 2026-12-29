import { NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Buckets held before expired ones are dropped. */
const SWEEP_THRESHOLD = 10_000;

function sweep(now: number): void {
  if (buckets.size < SWEEP_THRESHOLD) return;
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key);
  }
}

interface RateLimitResult {
  ok: boolean;
  /** Seconds until the window resets. */
  retryAfter: number;
}

function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }

  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { ok: true, retryAfter: 0 };
}

/** Budgets per user per minute, counted separately by each server instance. */
export const RATE_LIMITS = {
  /** One interview turn ≈ 1 request. */
  chat: { limit: 60, windowMs: 60_000 },
  /** Explicit user action on the report/drills pages. */
  coach: { limit: 20, windowMs: 60_000 },
  /** Tokens last ~10 minutes; the client refreshes far less often than this. */
  speechToken: { limit: 20, windowMs: 60_000 },
  /** Uploading + embedding a document is the most expensive single action. */
  documentUpload: { limit: 15, windowMs: 60_000 },
  /** Reads that fan out across a user's history, such as exports and reports. */
  heavyRead: { limit: 30, windowMs: 60_000 },
  /** Creates a session row per call, so it needs a ceiling like any write. */
  nextRound: { limit: 20, windowMs: 60_000 },
  standard: { limit: 60, windowMs: 60_000 },
} as const;

/** A ready-to-send 429, or null when the request may proceed. */
export function enforceRateLimit(
  key: string,
  config: { limit: number; windowMs: number },
): NextResponse | null {
  const result = checkRateLimit(key, config.limit, config.windowMs);
  if (result.ok) return null;

  return NextResponse.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfter),
        "Cache-Control": "no-store",
      },
    },
  );
}
