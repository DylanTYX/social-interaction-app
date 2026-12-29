import { NextResponse } from "next/server";

import { parsePersonaConfig } from "@/modules/personas/domain/persona-schema";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import {
  buildLoopProgress,
  sanitizeLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";
import {
  normalizeTag,
  parseArchivedView,
  parseSessionSort,
} from "@/modules/sessions/domain/session-organisation";
import {
  createSession,
  listSessions,
} from "@/modules/sessions/server/session-repository";
import {
  MAX_SCENARIO_DESCRIPTION_CHARS,
  MAX_SCENARIO_TITLE_CHARS,
} from "@/shared/lib/input-limits";
import { authenticatedRoute } from "@/shared/server/authenticated-route";
import {
  parseBoundedString,
  parseLimit,
  parseOffset,
  parseOptionalUuid,
} from "@/shared/server/query";
import { readJsonBody } from "@/shared/server/read-json";

export const runtime = "nodejs";

export const GET = authenticatedRoute(
  { name: "GET /api/sessions", bucket: "sessions" },
  async ({ request, supabase }) => {
    const { searchParams } = new URL(request.url);
    const limit = parseLimit(searchParams, { fallback: 25, max: 100 });
    const offset = parseOffset(searchParams);
    const query = searchParams.get("q") ?? undefined;
    const modeParam = searchParams.get("mode");
    const statusParam = searchParams.get("status");
    const mode =
      modeParam === "text" || modeParam === "voice" ? modeParam : undefined;
    const status =
      statusParam === "in_progress" ||
      statusParam === "completed" ||
      statusParam === "abandoned"
        ? statusParam
        : undefined;

    // Without these the list includes archived sessions, which still count in
    // the dashboard's statistics.
    const tag = normalizeTag(searchParams.get("tag")) ?? undefined;
    const archived = parseArchivedView(searchParams.get("archived"));
    const sort = parseSessionSort(searchParams.get("sort"));

    const { sessions, total } = await listSessions(supabase, {
      limit,
      offset,
      query,
      mode,
      status,
      tag,
      archived,
      sort,
    });
    return NextResponse.json({ sessions, total });
  },
);

export const POST = authenticatedRoute(
  { name: "POST /api/sessions", bucket: "sessions" },
  async ({ request, supabase, user }) => {
    const body = await readJsonBody<{
      practiceMode?: string;
      scenarioValue?: string;
      scenarioTitle?: string;
      scenarioDescription?: string;
      personaId?: string;
      jobDescriptionId?: string | null;
      resumeId?: string | null;
      personaConfig?: unknown;
      launchMeta?: unknown;
    }>(request);

    const practiceMode: PracticeMode =
      body.practiceMode === "voice" ? "voice" : "text";
    const scenarioValue =
      typeof body.scenarioValue === "string" && body.scenarioValue.trim()
        ? body.scenarioValue.trim()
        : null;
    const personaConfig = parsePersonaConfig(body.personaConfig);

    if (!scenarioValue || !personaConfig) {
      return NextResponse.json(
        {
          error:
            "Missing required fields. Expected `scenarioValue` and `personaConfig`.",
        },
        { status: 400 },
      );
    }

    const launchMeta = sanitizeLaunchMeta(body.launchMeta, practiceMode);
    const loopProgress = launchMeta ? buildLoopProgress(launchMeta) : null;

    const session = await createSession(supabase, user.id, {
      practiceMode,
      scenarioValue,
      scenarioTitle: parseBoundedString(body.scenarioTitle, {
        field: "scenarioTitle",
        max: MAX_SCENARIO_TITLE_CHARS,
      }),
      // Bounded because it is sent to the interviewer on every turn.
      scenarioDescription: parseBoundedString(body.scenarioDescription, {
        field: "scenarioDescription",
        max: MAX_SCENARIO_DESCRIPTION_CHARS,
      }),
      personaId: parseOptionalUuid(body.personaId, "personaId") ?? null,
      jobDescriptionId:
        parseOptionalUuid(body.jobDescriptionId, "jobDescriptionId") ?? null,
      resumeId: parseOptionalUuid(body.resumeId, "resumeId") ?? null,
      personaName: personaConfig.name,
      personaConfig,
      launchMeta,
      loopId: loopProgress?.loopId ?? null,
      loopProgress,
    });

    return NextResponse.json({ session }, { status: 201 });
  },
);
