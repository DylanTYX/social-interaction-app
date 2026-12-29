import { NextResponse } from "next/server";

import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

const MAX_FIELD_CHARS = 2_000;

function clamp(value: unknown, max = MAX_FIELD_CHARS): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

export const POST = authenticatedRoute(
  { name: "POST /api/client-errors", bucket: "clientError" },
  async ({ request, user }) => {
    const body = await readJsonBody<{
      scope?: unknown;
      message?: unknown;
      digest?: unknown;
      stack?: unknown;
      pathname?: unknown;
    }>(request, 16 * 1024);

    // Clamped because anyone signed in can write this text to the log.
    console.error("[client-error]", {
      userId: user.id,
      scope: clamp(body.scope, 60) ?? "unknown",
      pathname: clamp(body.pathname, 200),
      digest: clamp(body.digest, 100),
      message: clamp(body.message),
      stack: clamp(body.stack, 4_000),
    });

    return NextResponse.json({ ok: true });
  },
);
