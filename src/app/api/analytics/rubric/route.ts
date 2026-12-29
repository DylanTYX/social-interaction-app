import { NextResponse } from "next/server";

import { summariseAnswers } from "@/modules/progress/domain/progress-insights";
import { listRecentAnswerScores } from "@/modules/sessions/server/turn-analysis-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";

export const runtime = "nodejs";

export const GET = authenticatedRoute(
  {
    name: "GET /api/analytics/rubric",
    bucket: "analytics",
    limit: "heavyRead",
  },
  async ({ supabase }) => {
    const rows = await listRecentAnswerScores(supabase);
    return NextResponse.json({
      answers: rows.length,
      rounds: summariseAnswers(rows),
    });
  },
);
