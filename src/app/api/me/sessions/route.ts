import { NextResponse } from "next/server";

import { authenticatedRoute } from "@/shared/server/authenticated-route";

export const runtime = "nodejs";

/** Deletes every session of the current user, and by cascade its messages. */
export const DELETE = authenticatedRoute(
  { name: "DELETE /api/me/sessions", bucket: "meSessions" },
  async ({ supabase, user }) => {
    const { error } = await supabase
      .from("interview_sessions")
      .delete()
      .eq("user_id", user.id);

    if (error) {
      throw error;
    }

    return NextResponse.json({ ok: true });
  },
);
