import { describe, expect, it } from "vitest";

import { outlineBox, tooltipPosition } from "./tour-layout";

const VIEWPORT = { width: 1200, height: 800 };
const TOOLTIP = { width: 340, height: 200 };

describe("outlineBox", () => {
  it("pads the target", () => {
    expect(
      outlineBox({ top: 100, left: 100, width: 50, height: 20 }, VIEWPORT),
    ).toEqual({ top: 94, left: 94, width: 62, height: 32 });
  });

  it("stays inside the viewport", () => {
    expect(
      outlineBox({ top: 0, left: 0, width: 1200, height: 800 }, VIEWPORT),
    ).toEqual({ top: 6, left: 6, width: 1188, height: 788 });
  });
});

describe("tooltipPosition", () => {
  it("centres when there is no target", () => {
    expect(tooltipPosition(null, TOOLTIP, VIEWPORT)).toEqual({
      top: 300,
      left: 430,
    });
  });

  it("sits beside a target at the left edge", () => {
    const box = { top: 100, left: 10, width: 200, height: 40 };
    expect(tooltipPosition(box, TOOLTIP, VIEWPORT)).toEqual({
      top: 100,
      left: 226,
    });
  });

  it("sits under a target elsewhere, and above one near the bottom", () => {
    const box = { top: 100, left: 600, width: 200, height: 40 };
    expect(tooltipPosition(box, TOOLTIP, VIEWPORT)).toEqual({
      top: 156,
      left: 600,
    });
    expect(tooltipPosition({ ...box, top: 700 }, TOOLTIP, VIEWPORT).top).toBe(
      484,
    );
  });
});
