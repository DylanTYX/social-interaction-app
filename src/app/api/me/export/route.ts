import { NextResponse } from "next/server";

import { listJobDescriptions } from "@/modules/documents/server/job-description-repository";
import { listResumes } from "@/modules/documents/server/resume-repository";
import { listPersonas } from "@/modules/personas/server/persona-repository";
import { listMessages } from "@/modules/sessions/server/message-repository";
import { listSessions } from "@/modules/sessions/server/session-repository";
import { authenticatedRoute } from "@/shared/server/authenticated-route";

export const runtime = "nodejs";

/** Transcripts read at once. */
const EXPORT_CONCURRENCY = 5;
const MESSAGES_PER_SESSION = 500;
const MAX_SESSIONS = 500;
const MAX_DOCUMENTS = 200;

/** Bundles the user's data into one downloadable JSON document. */
export const GET = authenticatedRoute(
  { name: "GET /api/me/export", bucket: "export", limit: "heavyRead" },
  async ({ supabase, user }) => {
    const [{ sessions }, personas, jobDescriptions, resumes] =
      await Promise.all([
        listSessions(supabase, { limit: MAX_SESSIONS }),
        listPersonas(supabase, user.id),
        listJobDescriptions(supabase, { limit: MAX_DOCUMENTS }),
        listResumes(supabase, { limit: MAX_DOCUMENTS }),
      ]);

    const sessionsWithMessages = [];
    for (let i = 0; i < sessions.length; i += EXPORT_CONCURRENCY) {
      const batch = sessions.slice(i, i + EXPORT_CONCURRENCY);
      sessionsWithMessages.push(
        ...(await Promise.all(
          batch.map(async (session) => ({
            ...session,
            messages: await listMessages(supabase, session.id, {
              limit: MESSAGES_PER_SESSION,
            }),
          })),
        )),
      );
    }

    const exportedAt = new Date().toISOString();
    const payload = {
      exportedAt,
      user: {
        id: user.id,
        email: user.email ?? null,
        metadata: user.user_metadata ?? null,
      },
      sessions: sessionsWithMessages,
      personas,
      jobDescriptions,
      resumes,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="convotrainer-export-${exportedAt.slice(0, 10)}.json"`,
      },
    });
  },
);
