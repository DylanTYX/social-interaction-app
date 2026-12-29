import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { countSessionsForJobDescription } from "./session-repository";

/** The query behind the "N interviews use this job description" warning. */

function fakeSupabase(count: number | null) {
  const recorded: {
    table: string | null;
    select: Array<{
      columns: string;
      options?: { count?: string; head?: boolean };
    }>;
    eq: Array<{ column: string; value: unknown }>;
  } = { table: null, select: [], eq: [] };

  const builder = {
    select: (columns: string, options?: { count?: string; head?: boolean }) => {
      recorded.select.push({ columns, options });
      return builder;
    },
    eq: (column: string, value: unknown) => {
      recorded.eq.push({ column, value });
      return builder;
    },
    then: (
      resolve: (value: { count: number | null; error: null }) => unknown,
    ) => resolve({ count, error: null }),
  };

  return {
    client: {
      from: vi.fn((table: string) => {
        recorded.table = table;
        return builder;
      }),
    } as unknown as SupabaseClient,
    recorded,
  };
}

describe("countSessionsForJobDescription", () => {
  it("counts without fetching rows", async () => {
    const { client, recorded } = fakeSupabase(3);

    await countSessionsForJobDescription(client, "jd-1");

    expect(recorded.table).toBe("interview_sessions");
    expect(recorded.select[0].options).toEqual({ count: "exact", head: true });
    expect(recorded.eq).toEqual([
      { column: "job_description_id", value: "jd-1" },
    ]);
  });

  it("filters by status only when one is given", async () => {
    const { client, recorded } = fakeSupabase(1);

    await countSessionsForJobDescription(client, "jd-1", {
      status: "in_progress",
    });

    expect(recorded.eq).toEqual([
      { column: "job_description_id", value: "jd-1" },
      { column: "status", value: "in_progress" },
    ]);
  });

  it("treats a null count as zero", async () => {
    // PostgREST returns a null count when the header is absent.
    const { client } = fakeSupabase(null);
    await expect(countSessionsForJobDescription(client, "jd-1")).resolves.toBe(
      0,
    );
  });
});
