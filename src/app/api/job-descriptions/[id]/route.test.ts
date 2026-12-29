import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const getJobDescription = vi.fn();
const updateJobDescription = vi.fn();
const createEmbeddings = vi.fn();

vi.mock("@/shared/supabase/server", () => ({
  getCurrentUser: () => getCurrentUser(),
}));

vi.mock(
  "@/modules/documents/server/job-description-repository",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/modules/documents/server/job-description-repository")
      >();
    return {
      ...actual,
      getJobDescription: (...args: unknown[]) => getJobDescription(...args),
      updateJobDescription: (...args: unknown[]) =>
        updateJobDescription(...args),
    };
  },
);

vi.mock("@/shared/llm/embeddings", () => ({
  createEmbedding: vi.fn(),
  createEmbeddings: (...args: unknown[]) => createEmbeddings(...args),
}));

const { PATCH } = await import("./route");

const JD_ID = "11111111-1111-4111-8111-111111111111";
const SOMEONE_ELSES_ID = "22222222-2222-4222-8222-222222222222";
const LONG_TEXT = "A perfectly valid job description. ".repeat(10);

function ctx(id: string) {
  return { params: Promise.resolve({ id }) };
}

function patch(id: string, body: unknown) {
  return PATCH(
    new Request(`http://localhost/api/job-descriptions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    ctx(id),
  );
}

const RECORD = {
  id: JD_ID,
  title: "Data Analyst at Monzo",
  roleTitle: null,
  company: null,
  sourceUrl: null,
  notes: null,
  sourceType: "text" as const,
  rawText: LONG_TEXT,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({
    user: { id: "user-1" },
    // Every db call is mocked, so the client only has to exist.
    supabase: {},
  });
  getJobDescription.mockResolvedValue(RECORD);
  updateJobDescription.mockResolvedValue(RECORD);
});

describe("PATCH /api/job-descriptions/[id]", () => {
  it("404s an id the caller cannot see, without doing any work", async () => {
    getJobDescription.mockResolvedValue(null);

    const response = await patch(SOMEONE_ELSES_ID, { rawText: LONG_TEXT });

    expect(response.status).toBe(404);
    expect(createEmbeddings).not.toHaveBeenCalled();
    expect(updateJobDescription).not.toHaveBeenCalled();
  });

  it("rejects a non-string rawText rather than silently succeeding", async () => {
    for (const value of [null, 12345, { text: "hi" }]) {
      const response = await patch(JD_ID, { rawText: value });
      expect(response.status).toBe(400);
    }
    expect(updateJobDescription).not.toHaveBeenCalled();
  });

  it("rejects an empty rawText", async () => {
    const response = await patch(JD_ID, { rawText: "   " });

    expect(response.status).toBe(400);
    expect(updateJobDescription).not.toHaveBeenCalled();
  });

  it("passes a valid rawText through", async () => {
    const response = await patch(JD_ID, { rawText: LONG_TEXT });

    expect(response.status).toBe(200);
    expect(updateJobDescription).toHaveBeenCalledWith(
      expect.anything(),
      JD_ID,
      expect.objectContaining({ rawText: LONG_TEXT.trim() }),
      expect.objectContaining({ userId: "user-1" }),
    );
  });

  it("leaves rawText alone when the key is absent", async () => {
    // A metadata-only edit must not trigger a re-embed; that is what makes
    // renaming a company free and always allowed.
    await patch(JD_ID, { company: "Monzo" });

    const [, , appliedPatch] = updateJobDescription.mock.calls[0];
    expect(appliedPatch).not.toHaveProperty("rawText");
    expect(appliedPatch).toMatchObject({ company: "Monzo" });
  });
});
