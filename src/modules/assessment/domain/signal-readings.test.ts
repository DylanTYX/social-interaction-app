import { describe, expect, it } from "vitest";

import { readLanguageNotes } from "./signal-readings";

const withSignals = (signals: unknown) => ({ languageSignals: { signals } });

describe("readLanguageNotes", () => {
  it("pairs each signal's first phrase with its plain reading", () => {
    expect(
      readLanguageNotes(
        withSignals([
          {
            type: "OWNERSHIP_AMBIGUOUS",
            markers: ["was involved in", "helped with"],
          },
          { type: "IMPACT_UNQUANTIFIED", markers: ["significantly faster"] },
        ]),
      ),
    ).toEqual([
      { marker: "was involved in", reading: "your personal role is unclear" },
      {
        marker: "significantly faster",
        reading: "impact claimed without a number",
      },
    ]);
  });

  it("caps at three notes and drops unknown kinds", () => {
    const notes = readLanguageNotes(
      withSignals([
        { type: "NOT_A_REAL_SIGNAL", markers: ["x"] },
        { type: "OWNERSHIP_AMBIGUOUS", markers: ["helped with"] },
        { type: "DECISION_OWNER_UNCLEAR", markers: ["we decided"] },
        { type: "LEARNING_UNVERIFIED", markers: ["i learned"] },
        { type: "IMPACT_UNQUANTIFIED", markers: ["much faster"] },
      ]),
    );
    expect(notes).toHaveLength(3);
    expect(notes[0].marker).toBe("helped with");
  });

  it("survives an older or malformed analysis", () => {
    for (const analysis of [null, undefined, {}, withSignals("no")]) {
      expect(readLanguageNotes(analysis)).toEqual([]);
    }
    expect(
      readLanguageNotes(
        withSignals([{ type: "OWNERSHIP_AMBIGUOUS", markers: [42] }]),
      ),
    ).toEqual([]);
  });
});
