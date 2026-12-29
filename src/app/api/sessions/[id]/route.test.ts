import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const deleteSession = vi.fn();
const updateSession = vi.fn();
const getSession = vi.fn();
const getSessionActiveSeconds = vi.fn();

vi.mock("@/shared/supabase/server", () => ({
  getCurrentUser: () => getCurrentUser(),
}));

vi.mock(
  "@/modules/sessions/server/session-repository",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/modules/sessions/server/session-repository")
      >();
    return {
      ...actual,
      deleteSession: (...args: unknown[]) => deleteSession(...args),
      updateSession: (...args: unknown[]) => updateSession(...args),
      getSession: (...args: unknown[]) => getSession(...args),
      getSessionActiveSeconds: (...args: unknown[]) =>
        getSessionActiveSeconds(...args),
    };
  },
);

const { DELETE, PATCH } = await import("./route");

const SESSION_ID = "11111111-1111-4111-8111-111111111111";
const MISSING_ID = "22222222-2222-4222-8222-222222222222";

function ctx(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  getCurrentUser.mockReset();
  deleteSession.mockReset();
  deleteSession.mockResolvedValue(undefined);
  updateSession.mockReset();
  updateSession.mockResolvedValue({ id: SESSION_ID });
  getSession.mockReset();
  getSessionActiveSeconds.mockReset();
});

describe("DELETE /api/sessions/[id]", () => {
  it("refuses an unauthenticated caller and touches nothing", () => {
    getCurrentUser.mockResolvedValue({ supabase: {}, user: null });

    return DELETE(new Request("http://localhost"), ctx(SESSION_ID)).then(
      async (response) => {
        expect(response.status).toBe(401);
        expect(deleteSession).not.toHaveBeenCalled();
      },
    );
  });

  it("passes the id from the route through to the delete", async () => {
    getCurrentUser.mockResolvedValue({ supabase: {}, user: { id: "u1" } });

    const response = await DELETE(
      new Request("http://localhost"),
      ctx(SESSION_ID),
    );

    expect(response.status).toBe(200);
    expect(deleteSession).toHaveBeenCalledWith({}, SESSION_ID);
  });

  it("reports ok for an id that does not exist", async () => {
    // So a double-click or a stale row cannot produce a spurious error.
    getCurrentUser.mockResolvedValue({ supabase: {}, user: { id: "u1" } });

    const response = await DELETE(
      new Request("http://localhost"),
      ctx(MISSING_ID),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("404s a malformed id instead of letting Postgres raise", async () => {
    // Postgres raises an error for a malformed uuid.
    getCurrentUser.mockResolvedValue({ supabase: {}, user: { id: "u1" } });

    const response = await DELETE(new Request("http://localhost"), ctx("nope"));

    expect(response.status).toBe(404);
    expect(deleteSession).not.toHaveBeenCalled();
  });

  it("surfaces a database failure as a 500 rather than a silent success", async () => {
    getCurrentUser.mockResolvedValue({ supabase: {}, user: { id: "u1" } });
    deleteSession.mockRejectedValue(new Error("connection lost"));

    const response = await DELETE(
      new Request("http://localhost"),
      ctx(SESSION_ID),
    );

    expect(response.status).toBe(500);
  });
});

describe("PATCH /api/sessions/[id] — organising a session", () => {
  const patch = (body: unknown) =>
    PATCH(
      new Request("http://localhost", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      ctx(SESSION_ID),
    );
  const sent = (call = 0) => updateSession.mock.calls[call][2];

  beforeEach(() => {
    getCurrentUser.mockResolvedValue({ supabase: {}, user: { id: "u1" } });
  });

  it("renames, and a blank title resets to the generated one", async () => {
    await patch({ title: "  Acme final round  " });
    expect(sent(0).title).toBe("Acme final round");

    await patch({ title: "   " });
    expect(sent(1).title).toBeNull();
  });

  it("leaves every other field alone when only the title is sent", async () => {
    await patch({ title: "Acme" });
    const input = sent();
    expect(input.summary).toBeUndefined();
    expect(input.tags).toBeUndefined();
    expect(input.archivedAt).toBeUndefined();
  });

  it("normalises tags and refuses more than the limit", async () => {
    await patch({ tags: ["Acme", "acme", " #round 2 "] });
    expect(sent().tags).toEqual(["Acme", "round 2"]);

    const tooMany = await patch({
      tags: Array.from({ length: 13 }, (_, i) => `t${i}`),
    });
    expect(tooMany.status).toBe(400);
    expect(updateSession).toHaveBeenCalledTimes(1);
  });

  it("stamps the archive time on the server and clears it to unarchive", async () => {
    await patch({ archived: true });
    expect(Date.parse(sent(0).archivedAt)).not.toBeNaN();

    await patch({ archived: false });
    expect(sent(1).archivedAt).toBeNull();
  });
});

describe("PATCH /api/sessions/[id] — the duration of a completed session", () => {
  const complete = () =>
    PATCH(
      new Request("http://localhost", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        // What an older client still sends; the server must not trust it.
        body: JSON.stringify({ status: "completed", durationMinutes: 999 }),
      }),
      ctx(SESSION_ID),
    );
  const minutesAgo = (minutes: number) =>
    new Date(Date.now() - minutes * 60_000).toISOString();

  beforeEach(() => {
    getCurrentUser.mockResolvedValue({ supabase: {}, user: { id: "u1" } });
  });

  it("uses the time on screen, not the time since the session started", async () => {
    getSessionActiveSeconds.mockResolvedValue(12 * 60 + 20);
    getSession.mockResolvedValue({
      id: SESSION_ID,
      startedAt: minutesAgo(180),
    });

    await complete();

    expect(updateSession.mock.calls[0][2].durationMinutes).toBe(12);
    expect(getSession).not.toHaveBeenCalled();
  });

  it("reads a session on screen for under a minute as one minute", async () => {
    getSessionActiveSeconds.mockResolvedValue(20);
    await complete();
    expect(updateSession.mock.calls[0][2].durationMinutes).toBe(1);
  });

  it("falls back to elapsed time when nothing was recorded", async () => {
    getSessionActiveSeconds.mockResolvedValue(0);
    getSession.mockResolvedValue({ id: SESSION_ID, startedAt: minutesAgo(25) });
    await complete();
    expect(updateSession.mock.calls[0][2].durationMinutes).toBe(25);
  });

  it("still caps the fallback at a day", async () => {
    getSessionActiveSeconds.mockResolvedValue(null);
    getSession.mockResolvedValue({
      id: SESSION_ID,
      startedAt: minutesAgo(3 * 24 * 60),
    });
    await complete();
    expect(updateSession.mock.calls[0][2].durationMinutes).toBe(1440);
  });

  it("does not look duration up for a change that is not a completion", async () => {
    await PATCH(
      new Request("http://localhost", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Acme" }),
      }),
      ctx(SESSION_ID),
    );
    expect(getSessionActiveSeconds).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });
});
