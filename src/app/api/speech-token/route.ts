import { NextResponse } from "next/server";

import { issueSpeechToken } from "@/modules/speech/server/speech-token";
import { authenticatedRoute } from "@/shared/server/authenticated-route";

export const runtime = "nodejs";

export const GET = authenticatedRoute(
  {
    name: "GET /api/speech-token",
    bucket: "speech-token",
    limit: "speechToken",
  },
  async () =>
    NextResponse.json(await issueSpeechToken(), {
      headers: { "Cache-Control": "no-store" },
    }),
);
