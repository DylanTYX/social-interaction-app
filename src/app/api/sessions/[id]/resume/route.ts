import { NextResponse } from "next/server";

import { getJobDescription } from "@/modules/documents/server/job-description-repository";
import { getResume } from "@/modules/documents/server/resume-repository";
import { readLaunchMeta } from "@/modules/sessions/domain/session-launch-meta";
import { listMessages } from "@/modules/sessions/server/message-repository";
import { getSession } from "@/modules/sessions/server/session-repository";
import { listTurnAnalyses } from "@/modules/sessions/server/turn-analysis-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import { notFound } from "@/shared/server/errors";
import { parseUuid } from "@/shared/server/query";

export const runtime = "nodejs";

/** Everything needed to reopen an interview where it stopped. */
export const GET = authenticatedRoute<{ id: string }>(
  {
    name: "GET /api/sessions/[id]/resume",
    bucket: "resume",
    limit: "heavyRead",
  },
  async ({ params, supabase }) => {
    const id = parseUuid(params.id, "session id");
    const session = await getSession(supabase, id);
    if (!session) {
      return notFound("Session not found.");
    }

    const [messages, turnAnalyses] = await Promise.all([
      listMessages(supabase, id, { limit: 200 }),
      listTurnAnalyses(supabase, id),
    ]);

    let resume: { id: string; title: string } | null = null;
    if (session.resumeId) {
      const record = await getResume(supabase, session.resumeId);
      if (record) resume = { id: record.id, title: record.title };
    }

    let jobDescription: {
      id: string;
      title: string;
      roleTitle: string | null;
    } | null = null;

    if (session.jobDescriptionId) {
      const jd = await getJobDescription(supabase, session.jobDescriptionId);
      if (jd) {
        jobDescription = {
          id: jd.id,
          title: jd.title,
          roleTitle: jd.roleTitle,
        };
      }
    }

    return NextResponse.json({
      session,
      messages,
      turnAnalyses,
      launch: readLaunchMeta(session) ?? null,
      jobDescription,
      resume,
    });
  },
);
