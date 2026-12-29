import { describe, expect, it } from "vitest";

import {
  deliveryFigures,
  type DeliverySnapshot,
  readDeliverySnapshots,
} from "./delivery";

const snapshot = (
  overrides: Partial<DeliverySnapshot> = {},
): DeliverySnapshot => ({
  wpm: 150,
  wordCount: 100,
  durationSeconds: 40,
  fillerCount: 1,
  longPauseCount: 0,
  recordedAt: "2026-09-01T10:00:00.000Z",
  ...overrides,
});

describe("deliveryFigures", () => {
  it("weighs long answers more than short ones", () => {
    const figures = deliveryFigures([
      snapshot({ wordCount: 10, durationSeconds: 5, fillerCount: 1 }),
      snapshot({ wordCount: 290, durationSeconds: 115, fillerCount: 2 }),
    ]);
    expect(figures).toMatchObject({ wpm: 150, fillersPer100: 1, answers: 2 });
  });

  it("does not time an answer of a few words", () => {
    const figures = deliveryFigures([
      snapshot({ wordCount: 3, durationSeconds: 1 }),
    ]);
    expect(figures.wpm).toBeNull();
    expect(figures.paceLabel).toBeNull();
  });

  it("reports the longest pause, or nothing for older sessions", () => {
    expect(deliveryFigures([snapshot()]).longestPauseSeconds).toBeNull();
    expect(
      deliveryFigures([
        snapshot({ longestPauseSeconds: 2.6 }),
        snapshot({ longestPauseSeconds: 4.1 }),
      ]).longestPauseSeconds,
    ).toBe(4.1);
  });
});

describe("readDeliverySnapshots", () => {
  it("keeps good rows and drops malformed ones", () => {
    const rows = readDeliverySnapshots({
      deliverySnapshots: [
        snapshot(),
        { ...snapshot(), wordCount: "many" },
        { ...snapshot(), recordedAt: null },
        null,
      ],
    });
    expect(rows).toHaveLength(1);
  });

  it("is empty for a typed session", () => {
    expect(readDeliverySnapshots(null)).toEqual([]);
    expect(readDeliverySnapshots({})).toEqual([]);
  });
});
