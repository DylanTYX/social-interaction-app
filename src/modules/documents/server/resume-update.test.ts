import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { MAX_RESUME_CHARS } from "@/shared/lib/input-limits";

import { DocumentInUseError } from "./document-in-use";
import { updateResume } from "./resume-repository";

const LONG_TEXT = "Senior engineer, distributed systems. ".repeat(10);

interface Recorded {
  tables: string[];
  updates: Array<Record<string, unknown>>;
}

function fakeSupabase({ inProgress }: { inProgress: number }) {
  const recorded: Recorded = { tables: [], updates: [] };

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
        select: () => builder,
        eq: () => builder,
        maybeSingle: async () => ({
          data: {
            id: "resume-1",
            title: "Jane Doe · Resume",
            variant: null,
            notes: null,
            source_type: "text",
            raw_text: LONG_TEXT,
            truncated_from: null,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
          },
          error: null,
        }),
      };
      return builder;
    },
  } as unknown as SupabaseClient;

  return { client, recorded };
}

describe("updateResume with new text", () => {
  it("refuses while an interview is still in progress", async () => {
    const { client, recorded } = fakeSupabase({ inProgress: 2 });

    await expect(
      updateResume(client, "resume-1", { rawText: LONG_TEXT }),
    ).rejects.toBeInstanceOf(DocumentInUseError);

    await expect(
      updateResume(client, "resume-1", { rawText: LONG_TEXT }),
    ).rejects.toMatchObject({ inProgress: 2 });

    expect(recorded.updates).toEqual([]);
  });

  it("leaves metadata-only edits alone while a session is in progress", async () => {
    // An interview reads only the text live.
    const { client, recorded } = fakeSupabase({ inProgress: 3 });

    await updateResume(client, "resume-1", { variant: "PM version" });

    expect(recorded.updates).toEqual([{ variant: "PM version" }]);
    expect(recorded.tables).not.toContain("interview_sessions");
  });

  it("does not re-derive the title from the new text", async () => {
    // The title may have been set by hand.
    const { client, recorded } = fakeSupabase({ inProgress: 0 });

    await updateResume(client, "resume-1", { rawText: LONG_TEXT });

    for (const payload of recorded.updates) {
      expect(payload).not.toHaveProperty("title");
    }
  });

  it("applies the same cap as the upload path, and records it", async () => {
    const { client, recorded } = fakeSupabase({ inProgress: 0 });
    const oversize = "x".repeat(MAX_RESUME_CHARS + 5_000);

    await updateResume(client, "resume-1", { rawText: oversize });

    expect(recorded.updates[0].raw_text).toHaveLength(MAX_RESUME_CHARS);
    expect(recorded.updates[0].truncated_from).toBe(oversize.length);
  });

  it("clears truncation when the replacement text fits", async () => {
    // Otherwise a resume shortened once would keep claiming to be shortened
    // after the user trimmed it themselves and saved again.
    const { client, recorded } = fakeSupabase({ inProgress: 0 });

    await updateResume(client, "resume-1", { rawText: LONG_TEXT });

    expect(recorded.updates[0].truncated_from).toBeNull();
  });

  it("clears a field explicitly set to empty, and only that field", async () => {
    // Absent means "leave alone", empty means "clear".
    const { client, recorded } = fakeSupabase({ inProgress: 0 });

    await updateResume(client, "resume-1", { notes: "" });

    expect(recorded.updates).toEqual([{ notes: null }]);
  });
});
