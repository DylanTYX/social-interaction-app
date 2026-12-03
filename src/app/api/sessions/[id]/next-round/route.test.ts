import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionRecord } from "@/lib/db/sessions";
import type { InterviewLoopConfig } from "@/lib/interview-rounds";
import type { PersonaConfig } from "@/lib/persona-engine";
import { createDefaultInterviewSetup } from "@/lib/interview-setup";
import {
  buildLaunchMetaFromSetup,
  type SessionLaunchMeta,
} from "@/lib/session-launch-meta";

/**
 * The handover between rounds of a multi-round loop.
 *
 * `getCurrentUser` and the database helpers are mocked; the loop arithmetic,
 * the launch-meta carry-over and the brief are real. What is under test is what
 * this route decides on its own: who may advance a session, whether there is a
 * round left to advance to, that a double-click does not create two round twos,
 * and what the next session inherits — the loop position, the documents still
 * attached, the interviewer, and one note from the rounds already run.
 *
 * As with the other session routes, ownership is enforced by RLS: a foreign id
 * reads back as no session at all, which is what `getSession` returning null
 * stands in for here.
 */

const getCurrentUser = vi.fn();
const getSession = vi.fn();
const createSession = vi.fn();
const listMessages = vi.fn();
const listTurnAnalyses = vi.fn();
const listSessionsInLoop = vi.fn();
const listPersonas = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  getCurrentUser: () => getCurrentUser(),
}));

vi.mock("@/lib/db/sessions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/sessions")>();
  return {
    ...actual,
    getSession: (...args: unknown[]) => getSession(...args),
    createSession: (...args: unknown[]) => createSession(...args),
    listMessages: (...args: unknown[]) => listMessages(...args),
    listTurnAnalyses: (...args: unknown[]) => listTurnAnalyses(...args),
    listSessionsInLoop: (...args: unknown[]) => listSessionsInLoop(...args),
  };
});

vi.mock("@/lib/db/personas", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db/personas")>();
  return {
    ...actual,
    listPersonas: (...args: unknown[]) => listPersonas(...args),
  };
});

const { POST } = await import("@/app/api/sessions/[id]/next-round/route");

const ROUND_1_ID = "77777777-7777-4777-8777-777777777771";
const ROUND_2_ID = "77777777-7777-4777-8777-777777777772";
const NEW_ID = "77777777-7777-4777-8777-777777777779";
const LOOP_ID = "88888888-8888-4888-8888-888888888888";
const JD_ID = "99999999-9999-4999-8999-999999999999";
const RESUME_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BRIEF_PREAMBLE =
  "Notes from this candidate's earlier rounds today, shared by your colleagues.";

const SUPABASE = { tag: "supabase" };

const PERSONA: PersonaConfig = {
  name: "Priya Shah",
  nationality: "British",
  industry: "Fintech",
  seniority: "Recruiter",
  communicationStyle: "diplomatic",
  strictness: 4,
  warmth: 8,
  yearsExperience: 8,
  personalityTraits: [],
  boundaries: [],
  interestAreas: [],
};

const HIRING_MANAGER: PersonaConfig = {
  ...PERSONA,
  name: "Dan Mercer",
  seniority: "Hiring Manager",
  strictness: 8,
  warmth: 4,
};

function loop(currentRoundIndex: number, personaForRound3?: string): InterviewLoopConfig {
  return {
    enabled: true,
    templateId: "custom",
    breakMinutes: 5,
    currentRoundIndex,
    rounds: [
      {
        id: "r1",
        title: "Recruiter screen",
        type: "screening",
        durationMinutes: 15,
        practiceMode: "voice",
        focus: "Motivation and fit.",
      },
      {
        id: "r2",
        title: "Behavioural deep-dive",
        type: "behavioral",
        durationMinutes: 30,
        practiceMode: "text",
        focus: "Ownership and conflict.",
      },
      {
        id: "r3",
        title: "Hiring manager",
        type: "behavioral",
        durationMinutes: 30,
        practiceMode: "voice",
        focus: "Judgement.",
        ...(personaForRound3 ? { personaLibraryId: personaForRound3 } : {}),
      },
    ],
  };
}

function launchFor(
  interviewLoop: InterviewLoopConfig,
  extra: Partial<SessionLaunchMeta> = {},
): SessionLaunchMeta {
  return {
    ...buildLaunchMetaFromSetup({
      ...createDefaultInterviewSetup(),
      scenarioValue: "custom",
      customScenarioBrief: "Senior engineer at a payments company",
      interviewLoop,
    }),
    ...extra,
  };
}

function makeSession(overrides: Partial<SessionRecord> = {}): SessionRecord {
  const interviewLoop = loop(0);
  return {
    id: ROUND_1_ID,
    practiceMode: "voice",
    scenarioValue: "custom",
    scenarioTitle: "Round 1/3: Recruiter screen",
    scenarioDescription: "Senior engineer at a payments company",
    personaId: "persona-default",
    jobDescriptionId: null,
    resumeId: null,
    personaName: PERSONA.name,
    personaConfig: PERSONA,
    status: "completed",
    summary: null,
    turnCount: 8,
    scoredTurnCount: 4,
    averageScore: 71,
    durationMinutes: 14,
    metrics: null,
    launchMeta: launchFor(interviewLoop),
    loopId: LOOP_ID,
    loopProgress: { loopId: LOOP_ID, loop: interviewLoop, completedSessionIds: [] },
    competencyCoverage: null,
    title: null,
    tags: [],
    pinned: false,
    notes: null,
    archivedAt: null,
    startedAt: "2026-11-01T10:00:00.000Z",
    endedAt: "2026-11-01T10:15:00.000Z",
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

const ANALYSIS = {
  overallScore: 71,
  strengths: ["Clear motivation for the role"],
  gaps: ["Vague on salary expectations"],
  followupTopics: [],
};

const call = (id: string) =>
  POST(new Request("http://localhost", { method: "POST" }), {
    params: Promise.resolve({ id }),
  });

/** The input `createSession` was given. */
const created = () => createSession.mock.calls[0][2];

let userCounter = 0;
let userId = "";

beforeEach(() => {
  for (const mock of [
    getCurrentUser,
    getSession,
    createSession,
    listMessages,
    listTurnAnalyses,
    listSessionsInLoop,
    listPersonas,
  ]) {
    mock.mockReset();
  }

  // A fresh user per test, because the rate limiter is process-wide.
  userCounter += 1;
  userId = `next-round-user-${userCounter}`;
  getCurrentUser.mockResolvedValue({ supabase: SUPABASE, user: { id: userId } });

  getSession.mockResolvedValue(makeSession());
  listSessionsInLoop.mockResolvedValue([makeSession()]);
  listTurnAnalyses.mockResolvedValue([{ analysis: ANALYSIS }]);
  listMessages.mockResolvedValue([
    {
      id: "m0",
      role: "assistant",
      content: "Why are you looking to move now?",
      turnIndex: 0,
      createdAt: "2026-11-01T10:00:00.000Z",
    },
  ]);
  listPersonas.mockResolvedValue([]);
  createSession.mockImplementation(async (_db, _user, input) => ({
    ...makeSession(),
    ...input,
    id: NEW_ID,
    status: "in_progress",
  }));
});

describe("POST /api/sessions/[id]/next-round — who may advance what", () => {
  it("refuses an unauthenticated caller and reads nothing", async () => {
    getCurrentUser.mockResolvedValue({ supabase: SUPABASE, user: null });

    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(401);
    expect(getSession).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it("404s a malformed id before it reaches Postgres", async () => {
    const response = await call("not-a-uuid");

    expect(response.status).toBe(404);
    expect(getSession).not.toHaveBeenCalled();
  });

  it("404s a session the caller cannot see, and creates nothing", async () => {
    // Someone else's session: RLS returns no row, so there is nothing to copy.
    getSession.mockResolvedValue(null);

    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(404);
    expect(getSession).toHaveBeenCalledWith(SUPABASE, ROUND_1_ID);
    expect(createSession).not.toHaveBeenCalled();
  });

  it("400s a one-off session that is not part of a loop", async () => {
    getSession.mockResolvedValue(
      makeSession({
        launchMeta: launchFor({ ...loop(0), enabled: false }),
        loopProgress: null,
      }),
    );

    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "This session is not part of a multi-round loop.",
    });
    expect(createSession).not.toHaveBeenCalled();
  });

  it("400s the last round, which has nowhere to go", async () => {
    getSession.mockResolvedValue(
      makeSession({ launchMeta: launchFor(loop(2)) }),
    );

    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "No more rounds remain in this loop.",
    });
    expect(createSession).not.toHaveBeenCalled();
  });

  it("answers 429 once a user exceeds the per-minute budget", async () => {
    getSession.mockResolvedValue(null);
    for (let i = 0; i < 20; i += 1) {
      expect((await call(ROUND_1_ID)).status).toBe(404);
    }

    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(429);
    expect(getSession).toHaveBeenCalledTimes(20);
  });
});

describe("POST /api/sessions/[id]/next-round — creating the next round", () => {
  it("creates round two for the caller, carrying the loop forward", async () => {
    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(201);
    expect(createSession).toHaveBeenCalledTimes(1);
    const [db, owner, input] = createSession.mock.calls[0];
    expect(db).toBe(SUPABASE);
    expect(owner).toBe(userId);
    expect(input).toMatchObject({
      // The round decides the mode, not the session it follows.
      practiceMode: "text",
      scenarioValue: "custom",
      scenarioTitle: "Round 2/3: Behavioural deep-dive",
      personaId: "persona-default",
      personaName: PERSONA.name,
      personaConfig: PERSONA,
      loopId: LOOP_ID,
      loopProgress: {
        loopId: LOOP_ID,
        completedSessionIds: [ROUND_1_ID],
        loop: expect.objectContaining({ currentRoundIndex: 1 }),
      },
    });
    expect(input.scenarioDescription).toContain(
      "Interview loop round: Behavioural deep-dive.",
    );
    expect(input.launchMeta.interviewLoop.currentRoundIndex).toBe(1);

    const body = await response.json();
    expect(body.session.id).toBe(NEW_ID);
    expect(body.launchMeta).toEqual(input.launchMeta);
  });

  it("hands the next interviewer a brief built from the round just run", async () => {
    await call(ROUND_1_ID);

    expect(listTurnAnalyses).toHaveBeenCalledWith(SUPABASE, ROUND_1_ID);
    const brief: string = created().launchMeta.loopBrief;
    expect(brief).toContain(BRIEF_PREAMBLE);
    expect(brief).toContain("Recruiter screen");
    expect(brief).toContain("scored 71/100");
    expect(brief).toContain("Vague on salary expectations");
  });

  it("returns the existing next round on a repeat call instead of creating a second", async () => {
    const roundTwo = makeSession({
      id: ROUND_2_ID,
      status: "in_progress",
      loopProgress: {
        loopId: LOOP_ID,
        loop: loop(1),
        completedSessionIds: [ROUND_1_ID],
      },
      launchMeta: launchFor(loop(1)),
    });
    listSessionsInLoop.mockResolvedValue([makeSession(), roundTwo]);

    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(200);
    expect((await response.json()).session.id).toBe(ROUND_2_ID);
    expect(createSession).not.toHaveBeenCalled();
    // Returned before the brief, so a double-click spends nothing.
    expect(listTurnAnalyses).not.toHaveBeenCalled();
  });

  it("rebuilds the brief from the chain rather than appending to the inherited one", async () => {
    // Round 2 already carries a brief from round 1. Appending to it is how the
    // preamble came to appear twice in round 3 and three times in round 4.
    const inherited = `${BRIEF_PREAMBLE}\nRecruiter screen (Screening) — scored 71/100`;
    const roundOne = makeSession();
    const roundTwo = makeSession({
      id: ROUND_2_ID,
      averageScore: 64,
      launchMeta: launchFor(loop(1), { loopBrief: inherited }),
      loopProgress: {
        loopId: LOOP_ID,
        loop: loop(1),
        completedSessionIds: [ROUND_1_ID],
      },
    });
    getSession.mockResolvedValue(roundTwo);
    listSessionsInLoop.mockResolvedValue([roundOne, roundTwo]);

    const response = await call(ROUND_2_ID);

    expect(response.status).toBe(201);
    const brief: string = created().launchMeta.loopBrief;
    expect(brief.split(BRIEF_PREAMBLE)).toHaveLength(2);
    expect(brief).toContain("Recruiter screen");
    expect(brief).toContain("Behavioural deep-dive");
    expect(created().loopProgress.completedSessionIds).toEqual([
      ROUND_1_ID,
      ROUND_2_ID,
    ]);
    expect(created().scenarioTitle).toBe("Round 3/3: Hiring manager");
  });

  it("puts the round's own interviewer in front of the candidate when it names one", async () => {
    const roundTwo = makeSession({
      id: ROUND_2_ID,
      launchMeta: launchFor(loop(1, "persona-hm")),
      loopProgress: {
        loopId: LOOP_ID,
        loop: loop(1, "persona-hm"),
        completedSessionIds: [ROUND_1_ID],
      },
    });
    getSession.mockResolvedValue(roundTwo);
    listSessionsInLoop.mockResolvedValue([makeSession(), roundTwo]);
    listPersonas.mockResolvedValue([
      { id: "persona-hm", config: HIRING_MANAGER },
    ]);

    await call(ROUND_2_ID);

    // Looked up in the caller's own library.
    expect(listPersonas).toHaveBeenCalledWith(SUPABASE, userId);
    expect(created()).toMatchObject({
      personaId: "persona-hm",
      personaName: "Dan Mercer",
      personaConfig: HIRING_MANAGER,
    });
  });

  it("falls back to the inherited interviewer when the named one has been deleted", async () => {
    const roundTwo = makeSession({
      id: ROUND_2_ID,
      launchMeta: launchFor(loop(1, "persona-gone")),
      loopProgress: {
        loopId: LOOP_ID,
        loop: loop(1, "persona-gone"),
        completedSessionIds: [ROUND_1_ID],
      },
    });
    getSession.mockResolvedValue(roundTwo);
    listSessionsInLoop.mockResolvedValue([makeSession(), roundTwo]);
    listPersonas.mockResolvedValue([]);

    const response = await call(ROUND_2_ID);

    expect(response.status).toBe(201);
    expect(created()).toMatchObject({
      personaName: PERSONA.name,
      personaConfig: PERSONA,
    });
  });

  it("carries attached documents forward, and switches off one deleted mid-loop", async () => {
    const base = launchFor(loop(0));
    getSession.mockResolvedValue(
      makeSession({
        // The JD was deleted after round one (the FK nulled the column); the
        // resume is still there.
        jobDescriptionId: null,
        resumeId: RESUME_ID,
        launchMeta: {
          ...base,
          jobDescription: {
            ...base.jobDescription,
            enabled: true,
            mode: "saved",
            savedId: JD_ID,
          },
          resume: {
            ...base.resume!,
            enabled: true,
            mode: "saved",
            savedId: RESUME_ID,
          },
        },
      }),
    );

    await call(ROUND_1_ID);

    expect(created()).toMatchObject({ jobDescriptionId: null, resumeId: RESUME_ID });
    expect(created().launchMeta.jobDescription).toMatchObject({
      enabled: false,
      savedId: null,
    });
    expect(created().launchMeta.resume).toMatchObject({
      enabled: true,
      savedId: RESUME_ID,
    });
  });

  it("starts a loop id for a session that predates loop progress", async () => {
    getSession.mockResolvedValue(
      makeSession({ loopId: null, loopProgress: null }),
    );
    listSessionsInLoop.mockResolvedValue([]);

    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(201);
    const { loopId, loopProgress } = created();
    expect(loopId).toMatch(/^[0-9a-f-]{36}$/);
    expect(loopProgress).toMatchObject({
      loopId,
      completedSessionIds: [ROUND_1_ID],
    });
    // With no chain to read, the brief comes from the session itself.
    expect(listTurnAnalyses).toHaveBeenCalledWith(SUPABASE, ROUND_1_ID);
  });

  it("keeps the inherited brief when no earlier round was scored", async () => {
    listTurnAnalyses.mockResolvedValue([]);
    getSession.mockResolvedValue(
      makeSession({ launchMeta: launchFor(loop(0), { loopBrief: "Earlier note." }) }),
    );

    await call(ROUND_1_ID);

    expect(created().launchMeta.loopBrief).toBe("Earlier note.");
  });

  it("surfaces a failed create as a 500 rather than a silent success", async () => {
    createSession.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await call(ROUND_1_ID);

    expect(response.status).toBe(500);
  });
});
