import { describe, expect, it } from "vitest";

import { TurnTimer } from "./turn-timing";

const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("TurnTimer", () => {
  it("counts only the stages that run before the first token", async () => {
    // The summary refresh and coverage run after the reply is sent.
    const timer = new TurnTimer();

    await timer.time("analysis", true, () => tick(20));
    await timer.time("summary", false, () => tick(20));

    expect(timer.blockingMs()).toBeGreaterThanOrEqual(15);
    expect(timer.blockingMs()).toBeLessThan(40);
    expect(timer.all()).toHaveLength(2);
  });

  it("records a stage that threw, then rethrows", async () => {
    const timer = new TurnTimer();

    await expect(
      timer.time("analysis", true, async () => {
        await tick(10);
        throw new Error("scorer exploded");
      }),
    ).rejects.toThrow("scorer exploded");

    expect(timer.all().map((mark) => mark.stage)).toEqual(["analysis"]);
  });

  it("logs nothing when nothing was measured", () => {
    const timer = new TurnTimer();
    expect(() => timer.log({ sessionId: "s1" })).not.toThrow();
    expect(timer.blockingMs()).toBe(0);
  });
});
