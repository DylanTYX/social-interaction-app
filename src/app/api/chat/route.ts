import { NextResponse } from "next/server";

import { prepareTurn } from "@/modules/interview/server/turn-service";
import { streamTurn } from "@/modules/interview/server/turn-stream";
import { MAX_USER_MESSAGE_CHARS } from "@/shared/lib/input-limits";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { badRequest } from "@/shared/server/errors";
import { parseBoundedString } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";
/** A turn makes several model calls, which can outlast the platform default. */
export const maxDuration = 60;

interface ChatRequestBody {
  sessionId?: unknown;
  userMessage?: unknown;
  streamResponse?: unknown;
  /** "opening" asks the interviewer to speak first, with no user message. */
  mode?: unknown;
}

function shouldStreamResponse(value: unknown): boolean {
  return value === true || value === "true" || value === 1;
}

export const POST = authenticatedRoute(
  { name: "POST /api/chat", bucket: "chat", limit: "chat" },
  async ({ request, supabase }) => {
    const body = await readJsonBody<ChatRequestBody>(request);
    const sessionId =
      typeof body.sessionId === "string" ? body.sessionId.trim() : "";
    const userMessage =
      parseBoundedString(body.userMessage, {
        field: "userMessage",
        max: MAX_USER_MESSAGE_CHARS,
      }) ?? "";
    const isOpening = body.mode === "opening";

    if (!sessionId) {
      return badRequest("Missing required field: sessionId.");
    }
    if (!userMessage && !isOpening) {
      return badRequest("Missing required field: userMessage.");
    }

    const turn = await prepareTurn({
      supabase,
      sessionId,
      userMessage,
      isOpening,
    });

    if (shouldStreamResponse(body.streamResponse)) {
      return streamTurn(turn.run, turn.flushAccounting);
    }

    try {
      const { result, finalize } = await turn.run();
      await finalize();
      return NextResponse.json(result);
    } finally {
      await turn.flushAccounting();
    }
  },
);
