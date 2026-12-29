import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const listSessions = vi.fn();
const listMessages = vi.fn();
const listPersonas = vi.fn();
const listJobDescriptions = vi.fn();
const listResumes = vi.fn();

vi.mock("@/shared/supabase/server", () => ({
  getCurrentUser: () => getCurrentUser(),
}));
vi.mock("@/modules/sessions/server/session-repository", () => ({
  listSessions: (...args: unknown[]) => listSessions(...args),
}));
vi.mock("@/modules/sessions/server/message-repository", () => ({
  listMessages: (...args: unknown[]) => listMessages(...args),
}));
vi.mock("@/modules/personas/server/persona-repository", () => ({
  listPersonas: (...args: unknown[]) => listPersonas(...args),
}));
vi.mock("@/modules/documents/server/job-description-repository", () => ({
  listJobDescriptions: (...args: unknown[]) => listJobDescriptions(...args),
}));
vi.mock("@/modules/documents/server/resume-repository", () => ({
  listResumes: (...args: unknown[]) => listResumes(...args),
}));

const { GET } = await import("./route");

const SUPABASE = {};
const request = () => new Request("http://localhost/api/me/export");

beforeEach(() => {
  vi.resetAllMocks();
  getCurrentUser.mockResolvedValue({
    supabase: SUPABASE,
    user: { id: "export-user", email: "a@example.com" },
  });
  listSessions.mockResolvedValue({ sessions: [{ id: "s1" }], total: 1 });
  listMessages.mockResolvedValue([{ id: "m1", content: "Hello" }]);
  listPersonas.mockResolvedValue([{ id: "p1" }]);
  listJobDescriptions.mockResolvedValue([{ id: "jd1", rawText: "The role" }]);
  listResumes.mockResolvedValue([{ id: "r1", rawText: "My resume" }]);
});

describe("GET /api/me/export", () => {
  it("rejects a signed-out caller without reading anything", async () => {
    getCurrentUser.mockResolvedValue({ supabase: SUPABASE, user: null });

    expect((await GET(request())).status).toBe(401);
    expect(listResumes).not.toHaveBeenCalled();
  });

  it("includes sessions with transcripts, personas and both document types", async () => {
    const response = await GET(request());

    expect(response.headers.get("Content-Disposition")).toContain(
      "convotrainer-export-",
    );
    expect(await response.json()).toMatchObject({
      sessions: [{ id: "s1", messages: [{ id: "m1", content: "Hello" }] }],
      personas: [{ id: "p1" }],
      jobDescriptions: [{ id: "jd1", rawText: "The role" }],
      resumes: [{ id: "r1", rawText: "My resume" }],
    });
    expect(listResumes).toHaveBeenCalledWith(
      SUPABASE,
      expect.objectContaining({ limit: expect.any(Number) }),
    );
  });
});
