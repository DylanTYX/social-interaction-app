import { NextResponse } from "next/server";

import { findCriterion } from "@/modules/assessment/domain/rubrics";
import { isAnswerMode } from "@/modules/coaching/domain/coach-contract";
import { coachAnswer } from "@/modules/coaching/server/coach-service";
import { isRoundType } from "@/modules/rounds/domain/interview-rounds";
import {
  MAX_COACH_ANSWER_CHARS,
  MAX_COACH_QUESTION_CHARS,
} from "@/shared/lib/input-limits";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { malformedRequest } from "@/shared/server/errors";
import { parseBoundedString, parseOptionalUuid } from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";
// Calls a model, which can outlast the platform default.
export const maxDuration = 60;

/** Far past any real interview, and well inside the int4 column. */
const MAX_TURN_INDEX = 10_000;

/** The session turn being coached, when the request names one. */
function parseTurn(
  body: Record<string, unknown>,
): { sessionId: string; turnIndex: number } | null {
  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.trim()
      ? parseOptionalUuid(body.sessionId.trim())
      : undefined;
  const { turnIndex } = body;

  if (
    !sessionId ||
    typeof turnIndex !== "number" ||
    !Number.isInteger(turnIndex) ||
    turnIndex < 0 ||
    turnIndex > MAX_TURN_INDEX
  ) {
    return null;
  }
  return { sessionId, turnIndex };
}

export const POST = authenticatedRoute(
  { name: "POST /api/coach/suggested-answer", bucket: "coach", limit: "coach" },
  async ({ request, supabase }) => {
    const body = await readJsonBody<Record<string, unknown>>(request);
    const question = parseBoundedString(body.question, {
      field: "The question",
      max: MAX_COACH_QUESTION_CHARS,
    });
    const answer = parseBoundedString(body.answer, {
      field: "Your answer",
      max: MAX_COACH_ANSWER_CHARS,
    });
    const turn = parseTurn(body);
    const roundType = isRoundType(body.roundType) ? body.roundType : undefined;

    if (!question || !answer) {
      throw malformedRequest("Missing question or answer.");
    }

    return NextResponse.json(
      await coachAnswer(supabase, {
        question,
        answer,
        roundType,
        answerMode: isAnswerMode(body.answerMode) ? body.answerMode : "text",
        focus: findCriterion(roundType, body.focus),
        turn,
      }),
    );
  },
);
