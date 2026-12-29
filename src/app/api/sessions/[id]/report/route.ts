import { NextResponse } from "next/server";

import { getJobDescription } from "@/modules/documents/server/job-description-repository";
import { listMessages } from "@/modules/sessions/server/message-repository";
import { getSession } from "@/modules/sessions/server/session-repository";
import { listTurnAnalyses } from "@/modules/sessions/server/turn-analysis-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { notFound } from "@/shared/server/errors";
import { parseUuid } from "@/shared/server/query";

export const runtime = "nodejs";

const MAX_REPORT_MESSAGES = 400;

/** Everything the report page needs, in one round trip. */
export const GET = authenticatedRoute<{ id: string }>(
  {
    name: "GET /api/sessions/[id]/report",
    bucket: "report",
    limit: "heavyRead",
  },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id, "session id");
    const session = await getSession(supabase, id);
    if (!session) {
      return notFound();
    }

    const [messages, turnAnalyses] = await Promise.all([
      listMessages(supabase, id, { limit: MAX_REPORT_MESSAGES }),
      listTurnAnalyses(supabase, id),
    ]);

    let jobDescription: {
      id: string;
      title: string;
      roleTitle: string | null;
      company: string | null;
    } | null = null;
    if (session.jobDescriptionId) {
      const record = await getJobDescription(
        supabase,
        session.jobDescriptionId,
      );
      if (record) {
        jobDescription = {
          id: record.id,
          title: record.title,
          roleTitle: record.roleTitle,
          company: record.company,
        };
      }
    }

    return NextResponse.json({
      session,
      messages,
      turnAnalyses,
      jobDescription,
    });
  },
);
