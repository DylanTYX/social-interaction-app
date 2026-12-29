import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DocumentInUseError } from "./document-in-use";
import { updateJobDescription } from "./job-description-repository";

vi.mock("@/shared/llm/embeddings", () => ({
  createEmbedding: vi.fn(),
  // One vector per chunk; the values are irrelevant, the count is not.
  createEmbeddings: vi.fn(async (contents: string[]) =>
    contents.map(() => [0.1, 0.2, 0.3]),
  ),
}));

const LONG_TEXT = "A rewritten job description. ".repeat(20);

interface Recorded {
  tables: string[];
  updates: Array<Record<string, unknown>>;
  deletedFrom: string[];
  inserted: number;
}

function fakeSupabase({ inProgress }: { inProgress: number }) {
  const recorded: Recorded = {
    tables: [],
    updates: [],
    deletedFrom: [],
    inserted: 0,
  };

  const client = {
    from: (table: string) => {
      recorded.tables.push(table);

      if (table === "interview_sessions") {
        const counter = {
          select: () => counter,
          eq: () => counter,
          then: (resolve: (v: { count: number; error: null }) => unknown) =>
            resolve({ count: inProgress, error: null }),
        };
        return counter;
      }

      const builder = {
        update: (payload: Record<string, unknown>) => {
          recorded.updates.push(payload);
          return builder;
        },
        insert: (rows: unknown[]) => {
          recorded.inserted += rows.length;
          return builder;
        },
        delete: () => {
          recorded.deletedFrom.push(table);
          return builder;
        },
        select: () => builder,
        eq: () => builder,
        maybeSingle: async () => ({
          data: {
            id: "jd-1",
            title: "Data Analyst at Monzo",
            role_title: null,
            company: null,
            source_url: null,
            notes: null,
            source_type: "text",
            raw_text: LONG_TEXT,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
          },
          error: null,
        }),
        then: (resolve: (v: { error: null }) => unknown) =>
          resolve({ error: null }),
      };
      return builder;
    },
  } as unknown as SupabaseClient;

  return { client, recorded };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("updateJobDescription with new text", () => {
  it("refuses while an interview is still in progress", async () => {
    const { client, recorded } = fakeSupabase({ inProgress: 2 });

    await expect(
      updateJobDescription(
        client,
        "jd-1",
        { rawText: LONG_TEXT },
        { userId: "user-1" },
      ),
    ).rejects.toBeInstanceOf(DocumentInUseError);

    await expect(
      updateJobDescription(
        client,
        "jd-1",
        { rawText: LONG_TEXT },
        { userId: "user-1" },
      ),
    ).rejects.toMatchObject({ inProgress: 2 });

    expect(recorded.updates).toEqual([]);
    expect(recorded.deletedFrom).toEqual([]);
  });

  it("replaces the chunks rather than appending to them", async () => {
    const { client, recorded } = fakeSupabase({ inProgress: 0 });

    await updateJobDescription(
      client,
      "jd-1",
      { rawText: LONG_TEXT },
      { userId: "user-1" },
    );

    expect(recorded.deletedFrom).toEqual(["job_description_chunks"]);
    expect(recorded.inserted).toBeGreaterThan(0);
    expect(recorded.updates[0]).toHaveProperty("raw_text");
  });

  it("does not re-derive the title from the new text", async () => {
    // The title may have been set by hand.
    const { client, recorded } = fakeSupabase({ inProgress: 0 });

    await updateJobDescription(
      client,
      "jd-1",
      { rawText: LONG_TEXT },
      { userId: "user-1" },
    );

    for (const payload of recorded.updates) {
      expect(payload).not.toHaveProperty("title");
    }
  });

  it("leaves metadata-only edits alone while a session is in progress", async () => {
    // An interview reads only the text live.
    const { client, recorded } = fakeSupabase({ inProgress: 3 });

    await updateJobDescription(client, "jd-1", { company: "Monzo" });

    expect(recorded.updates).toEqual([{ company: "Monzo" }]);
    expect(recorded.tables).not.toContain("interview_sessions");
  });
});
