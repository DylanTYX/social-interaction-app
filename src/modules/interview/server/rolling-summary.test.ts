import { describe, expect, it } from "vitest";

import {
  RECENT_MESSAGES_KEPT,
  selectMessagesToSummarize,
  selectRecentMessages,
  shouldRefreshSummary,
  SUMMARY_REFRESH_MESSAGES,
} from "./rolling-summary";

function conversation(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
    content: `message ${i}`,
  }));
}

describe("selectRecentMessages", () => {
  it("returns everything for a short conversation", () => {
    const messages = conversation(RECENT_MESSAGES_KEPT);
    expect(selectRecentMessages(messages)).toEqual(messages);
  });

  it("keeps only the tail once the conversation grows", () => {
    const messages = conversation(20);
    const recent = selectRecentMessages(messages);

    expect(recent).toHaveLength(RECENT_MESSAGES_KEPT);
    expect(recent[recent.length - 1].content).toBe("message 19");
  });
});

describe("selectMessagesToSummarize", () => {
  it("summarizes nothing while everything still fits verbatim", () => {
    expect(selectMessagesToSummarize(conversation(RECENT_MESSAGES_KEPT))).toBe(
      null,
    );
  });

  it("summarizes everything ahead of the verbatim tail", () => {
    const older = selectMessagesToSummarize(conversation(10));
    expect(older).toHaveLength(10 - RECENT_MESSAGES_KEPT);
    expect(older?.[0].content).toBe("message 0");
  });

  it("partitions the conversation without gaps or overlap", () => {
    const messages = conversation(15);
    const older = selectMessagesToSummarize(messages) ?? [];
    const recent = selectRecentMessages(messages);

    expect([...older, ...recent]).toEqual(messages);
  });
});

describe("shouldRefreshSummary", () => {
  it("does not refresh while the whole conversation fits verbatim", () => {
    expect(shouldRefreshSummary(RECENT_MESSAGES_KEPT, false)).toBe(false);
    expect(shouldRefreshSummary(RECENT_MESSAGES_KEPT, true)).toBe(false);
  });

  it("builds the first summary as soon as messages age out", () => {
    expect(shouldRefreshSummary(RECENT_MESSAGES_KEPT + 1, false)).toBe(true);
  });

  it("then refreshes every other turn", () => {
    // 8 and 9 messages are both turn 4.
    expect(shouldRefreshSummary(8, true)).toBe(true);
    expect(shouldRefreshSummary(9, true)).toBe(true);
    expect(shouldRefreshSummary(10, true)).toBe(false);
    expect(shouldRefreshSummary(12, true)).toBe(true);
  });

  it("refreshes a VOICE session, whose message count is always odd", () => {
    const refreshes = simulate({ startsOdd: true });
    expect(refreshes.length).toBeGreaterThan(2);
  });

  it("refreshes a TEXT session at the same cadence", () => {
    const voice = simulate({ startsOdd: true }).length;
    const text = simulate({ startsOdd: false }).length;
    expect(Math.abs(voice - text)).toBeLessThanOrEqual(1);
  });

  it("never lets more than SUMMARY_REFRESH_MESSAGES age out, in either mode", () => {
    // The transcript window is sized from this.
    for (const startsOdd of [true, false]) {
      let sinceRefresh = 0;
      let worst = 0;
      let hasSummary = false;
      for (let total = startsOdd ? 1 : 2; total <= 60; total += 2) {
        if (hasSummary) sinceRefresh += 2;
        if (shouldRefreshSummary(total, hasSummary)) {
          sinceRefresh = 0;
          hasSummary = true;
        }
        worst = Math.max(worst, sinceRefresh);
      }
      expect(worst, startsOdd ? "voice" : "text").toBeLessThanOrEqual(
        SUMMARY_REFRESH_MESSAGES,
      );
    }
  });
});

/** Walk a real session's message counts and record when it summarises. */
function simulate({ startsOdd }: { startsOdd: boolean }): number[] {
  const refreshes: number[] = [];
  let hasSummary = false;
  for (let total = startsOdd ? 1 : 2; total <= 40; total += 2) {
    if (shouldRefreshSummary(total, hasSummary)) {
      refreshes.push(total);
      hasSummary = true;
    }
  }
  return refreshes;
}
