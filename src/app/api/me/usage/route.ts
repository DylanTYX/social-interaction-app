import { NextResponse } from "next/server";

import { summariseUsage } from "@/modules/usage/domain/usage-summary";
import { listUsage } from "@/modules/usage/server/usage-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";

export const runtime = "nodejs";

const WINDOW_DAYS: Record<string, number | null> = {
  "7d": 7,
  "30d": 30,
  all: null,
};

/**
 * What the caller's own model calls cost. The price table stays on the server;
 * only the finished figure goes to the client.
 */
export const GET = authenticatedRoute(
  { name: "GET /api/me/usage", bucket: "usage", limit: "heavyRead" },
  async ({ request, supabase }) => {
    const params = new URL(request.url).searchParams;
    const sessionId = params.get("session");
    const requestedWindow = params.get("window") ?? "30d";
    const days =
      requestedWindow in WINDOW_DAYS ? WINDOW_DAYS[requestedWindow] : 30;

    // A session's usage is all of it, however old the session is.
    const since =
      sessionId || days === null
        ? null
        : new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const records = await listUsage(supabase, { since, sessionId });

    return NextResponse.json({
      window: sessionId
        ? "session"
        : requestedWindow in WINDOW_DAYS
          ? requestedWindow
          : "30d",
      since: since?.toISOString() ?? null,
      usage: summariseUsage(records),
    });
  },
);
