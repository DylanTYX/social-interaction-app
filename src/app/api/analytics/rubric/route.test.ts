import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const listRecentAnswerScores = vi.fn();

vi.mock("@/shared/supabase/server", () => ({
  getCurrentUser: () => getCurrentUser(),
}));

vi.mock(
  "@/modules/sessions/server/turn-analysis-repository",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/modules/sessions/server/turn-analysis-repository")
      >();
    return {
      ...actual,
      listRecentAnswerScores: (...args: unknown[]) =>
        listRecentAnswerScores(...args),
    };
  },
);

const { GET } = await import("./route");

const SUPABASE = {} as SupabaseClient;

beforeEach(() => {
  getCurrentUser.mockReset();
  listRecentAnswerScores.mockReset();
  getCurrentUser.mockResolvedValue({
    supabase: SUPABASE,
    user: { id: "analytics-user" },
  });
});

describe("GET /api/analytics/rubric", () => {
  it("rejects a signed-out caller without reading anything", async () => {
    getCurrentUser.mockResolvedValue({ supabase: SUPABASE, user: null });
    const response = await GET(new Request("http://test/api/analytics/rubric"));
    expect(response.status).toBe(401);
    expect(listRecentAnswerScores).not.toHaveBeenCalled();
  });

  it("returns a summary by round type, not the raw rows", async () => {
    listRecentAnswerScores.mockResolvedValue([
      {
        roundType: "behavioral",
        analysis: {
          criteria: { relevance: 4, situation: 4, action: 3, result: 2 },
          nextStep: "Give the outcome a number.",
        },
        notes: ["No number on the outcome."],
      },
    ]);

    const response = await GET(new Request("http://test/api/analytics/rubric"));
    expect(response.status).toBe(200);
    const body = await response.json();

    expect(listRecentAnswerScores).toHaveBeenCalledWith(SUPABASE);
    expect(body.answers).toBe(1);
    expect(body.rounds).toHaveLength(1);
    expect(body.rounds[0]).toMatchObject({
      roundType: "behavioral",
      answers: 1,
      notes: ["No number on the outcome."],
    });
    expect(body.rounds[0].weakest).toBeNull();
    expect(
      body.rounds[0].criteria.map((c: { label: string }) => c.label),
    ).toEqual([
      "Answers the question",
      "Situation and task",
      "Your own actions",
      "Result",
    ]);
    expect(JSON.stringify(body)).not.toContain("Give the outcome a number.");
  });
});
