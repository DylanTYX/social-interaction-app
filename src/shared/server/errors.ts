import { NextResponse } from "next/server";

import { GENERIC_ERROR_MESSAGE } from "@/shared/lib/user-facing-error";

const MALFORMED = "That didn't go through. Reload the page and try again.";

/** Postgres and PostgREST codes for a missing column or table. */
const SCHEMA_BEHIND_CODES = new Set(["42703", "42P01", "PGRST204", "PGRST205"]);
const SCHEMA_BEHIND =
  "The database is behind this version of the app. Apply the newest migrations in supabase/migrations, in order.";

/** Production responses never carry detail meant for the deployment's owner. */
function showsOperatorDetail(): boolean {
  return process.env.NODE_ENV !== "production";
}

function newRef(): string {
  return (
    globalThis.crypto?.randomUUID?.().slice(0, 8) ??
    Math.random().toString(36).slice(2, 10)
  );
}

/** Log the real error and return an opaque 500 whose `ref` finds that log line. */
function serverError(scope: string, error: unknown): NextResponse {
  const ref = newRef();
  const code = safeErrorCode(error);
  const hint = code && SCHEMA_BEHIND_CODES.has(code) ? SCHEMA_BEHIND : null;
  console.error(
    `[${scope}] ref=${ref}${code ? ` code=${code}` : ""}${hint ? ` hint="${hint}"` : ""}`,
    error,
  );
  return NextResponse.json(
    {
      error: GENERIC_ERROR_MESSAGE,
      ref,
      ...(showsOperatorDetail() && code ? { code } : {}),
      ...(showsOperatorDetail() && hint ? { hint } : {}),
    },
    { status: 500 },
  );
}

/** A database error class, if the error carries one — and only that. */
function safeErrorCode(error: unknown): string | null {
  const code =
    typeof error === "object" && error !== null
      ? (error as { code?: unknown }).code
      : undefined;
  return typeof code === "string" && /^([0-9A-Z]{5}|PGRST\d{3})$/.test(code)
    ? code
    : null;
}

/** 400 with a message written by us — safe to show the user verbatim. */
export function badRequest(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}

/** 401 for a missing or expired session. */
export function unauthorized(): NextResponse {
  return NextResponse.json(
    { error: "Your session has expired. Sign in again." },
    { status: 401 },
  );
}

/** 404 for a row that does not exist, or that RLS hides from this user. */
export function notFound(message = "We couldn't find that."): NextResponse {
  return NextResponse.json({ error: message }, { status: 404 });
}

/** An error whose message was written for the user and is safe to return. */
export class ClientVisibleError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    /** What whoever runs the deployment should fix. */
    readonly operatorHint?: string,
    /** Extra fields for the response body, safe for the client to read. */
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ClientVisibleError";
  }
}

/** For a request no screen of ours sends. `detail` is logged, never shown. */
export function malformedRequest(detail: string): ClientVisibleError {
  return new ClientVisibleError(MALFORMED, 400, detail);
}

/** Return a `ClientVisibleError` as authored, and anything else as a 500. */
export function handleRouteError(scope: string, error: unknown): NextResponse {
  if (error instanceof ClientVisibleError) {
    if (!error.operatorHint) {
      return NextResponse.json(
        { error: error.message, ...error.details },
        { status: error.status },
      );
    }
    const ref = newRef();
    console.error(`[${scope}] ref=${ref} hint="${error.operatorHint}"`);
    return NextResponse.json(
      {
        error: error.message,
        ref,
        ...(showsOperatorDetail() ? { hint: error.operatorHint } : {}),
      },
      { status: error.status },
    );
  }
  return serverError(scope, error);
}
