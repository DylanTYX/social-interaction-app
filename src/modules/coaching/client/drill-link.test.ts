import { describe, expect, it } from "vitest";

import { drillHref } from "./drill-link";

describe("drillHref", () => {
  it("opens the topic for the round, on the part to work on", () => {
    expect(drillHref("behavioral", "result")).toBe(
      "/dashboard/drills?topic=behavioural&focus=result",
    );
  });

  it("leaves the part out when nothing needs work", () => {
    expect(drillHref("behavioral")).not.toContain("focus");
  });
});
