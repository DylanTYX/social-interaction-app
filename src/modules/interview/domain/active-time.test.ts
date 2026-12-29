import { describe, expect, it } from "vitest";

import {
  ACTIVITY_CHUNK_SECONDS,
  createActiveTimeTracker,
  MAX_COUNTED_GAP_MS,
} from "./active-time";

const SECOND = 1000;

describe("createActiveTimeTracker", () => {
  it("counts nothing until it is told to", () => {
    const tracker = createActiveTimeTracker();
    expect(tracker.take(45 * SECOND)).toBe(0);
  });

  it("counts time on screen and none of the time away", () => {
    const tracker = createActiveTimeTracker();
    tracker.setCounting(true, 0);
    expect(tracker.take(30 * SECOND)).toBe(30);

    tracker.setCounting(false, 40 * SECOND);
    tracker.setCounting(true, 3_640 * SECOND);
    expect(tracker.take(3_660 * SECOND)).toBe(10 + 20);
  });

  it("reports at most one request's worth and keeps the rest", () => {
    const tracker = createActiveTimeTracker();
    tracker.setCounting(true, 0);
    for (let t = 30; t <= 300; t += 30) tracker.setCounting(true, t * SECOND);
    tracker.setCounting(false, 300 * SECOND);

    expect(tracker.take(300 * SECOND)).toBe(ACTIVITY_CHUNK_SECONDS);
    expect(tracker.take(300 * SECOND)).toBe(ACTIVITY_CHUNK_SECONDS);
    expect(tracker.take(300 * SECOND)).toBe(60);
    expect(tracker.take(300 * SECOND)).toBe(0);
  });

  it("carries seconds whose report failed into the next one", () => {
    const tracker = createActiveTimeTracker();
    tracker.setCounting(true, 0);
    const sent = tracker.take(25 * SECOND);
    tracker.restore(sent);
    expect(tracker.take(30 * SECOND)).toBe(30);
  });

  it("does not count a laptop asleep with the interview on screen", () => {
    const tracker = createActiveTimeTracker();
    tracker.setCounting(true, 0);
    const counted = tracker.take(8 * 3_600 * SECOND);
    expect(counted).toBe(MAX_COUNTED_GAP_MS / SECOND);
  });

  it("keeps fractions of a second for later instead of rounding them away", () => {
    const tracker = createActiveTimeTracker();
    tracker.setCounting(true, 0);
    expect(tracker.take(29_600)).toBe(29);
    expect(tracker.take(30_000)).toBe(1);
  });

  it("does not restart the count when told to count while already counting", () => {
    const tracker = createActiveTimeTracker();
    tracker.setCounting(true, 0);
    tracker.setCounting(true, 20 * SECOND);
    expect(tracker.take(50 * SECOND)).toBe(50);
  });
});
