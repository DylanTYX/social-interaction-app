/**
 * The persona's voice in the private note. Warmth and pushback were the two
 * dials a blind judge could barely see, because they
 * only reached the part of the prompt the model reads least; these tests pin
 * what now reaches the part it follows.
 */

import { describe, expect, it } from "vitest";

import { makeAnalysis } from "@/lib/test-support/analysis";
import { deliveryLines, escalationLine, warmthBand } from "./persona-delivery";
import { buildSteeringBlock } from "./steering-block";

const note = (
  warmth: number,
  pushback: number,
  strategy: Parameters<typeof deliveryLines>[1] = "PROBE_ACTION",
  escalate = false,
) =>
  buildSteeringBlock(
    makeAnalysis({
      overallScore: 58,
      strengths: ["clear timeline"],
      gaps: ["no metrics"],
    }),
    strategy,
    "the answer was vague about ownership",
    "what they did themselves",
    6,
    escalate,
    false,
    { warmth, pushback },
  );

describe("warmthBand", () => {
  it("uses the same bands as the dial's label", () => {
    expect([1, 4, 5, 7, 8, 10].map(warmthBand)).toEqual([
      "reserved",
      "reserved",
      "neutral",
      "neutral",
      "warm",
      "warm",
    ]);
  });
});

describe("deliveryLines", () => {
  it("lets a warm interviewer be friendly without grading", () => {
    const line = deliveryLines({ warmth: 9, pushback: 5 }, "PROBE_ACTION").find(
      (l) => l.startsWith("- Delivery:"),
    );
    expect(line).toContain("warm");
    expect(line).toContain("never say whether the answer was good");
  });

  it("tells a reserved interviewer to start with the question", () => {
    const line = deliveryLines({ warmth: 2, pushback: 5 }, "PROBE_ACTION").find(
      (l) => l.startsWith("- Delivery:"),
    );
    expect(line).toContain("Start straight with the question");
  });

  it("gives warm and reserved interviewers different notes for the same turn", () => {
    expect(note(9, 5)).not.toEqual(note(2, 5));
  });

  it("repeats the challenge rung only when pushback is high", () => {
    expect(note(5, 9)).toContain("- Challenge: Name two claims");
    expect(note(5, 7)).toContain("- Challenge: Name one claim");
    expect(note(5, 5)).not.toContain("- Challenge:");
  });

  it("turns low pushback into curiosity without cancelling the move", () => {
    // The weakness-driven move still happens; only its framing changes, so
    // the note never says "do not ask".
    const low = note(5, 1, "DRILL_SPECIFICITY");
    expect(low).toContain("- Challenge: none.");
    expect(low).toContain("invite them to tell you more");
    expect(low).not.toMatch(/do not ask(?! what they)/i);
    expect(note(5, 3)).toContain("Ask with curiosity rather than doubt");
  });

  it("never stacks a challenge on a curveball or a clarifying question", () => {
    expect(note(5, 9, "PIVOT_TOPIC")).not.toContain("- Challenge:");
    expect(note(5, 9, "HYPOTHETICAL_TWIST")).not.toContain("- Challenge:");
    expect(note(5, 9, "CLARIFY_SITUATION")).not.toContain("- Challenge:");
  });

  it("puts the persona's voice last, where it is read most reliably", () => {
    const lines = note(9, 9).split("\n");
    expect(lines.at(-1)).toContain("- Delivery: very warm");
    expect(lines.at(-2)).toContain("- Challenge:");
  });

  it("adds nothing for an interviewer with no persona", () => {
    const plain = buildSteeringBlock(
      makeAnalysis({ overallScore: 58 }),
      "PROBE_ACTION",
      "reason",
      "focus",
      6,
      false,
      false,
    );
    expect(plain).not.toContain("Delivery");
  });
});

describe("escalationLine", () => {
  it("presses kindly when warm and bluntly when reserved or sceptical", () => {
    expect(escalationLine({ warmth: 9, pushback: 9 })).toContain("kindly");
    expect(escalationLine({ warmth: 2, pushback: 5 })).toContain(
      "say plainly what is missing",
    );
    expect(escalationLine({ warmth: 5, pushback: 9 })).toContain(
      "say plainly what is missing",
    );
    expect(escalationLine({ warmth: 5, pushback: 5 })).toBe(
      "- The answer was weak or repeated; be firmer and push for specifics.",
    );
  });

  it("reaches the note when the answer was weak", () => {
    expect(note(9, 5, "DRILL_SPECIFICITY", true)).toContain("kindly");
  });
});

describe("no persona grades the answer out loud", () => {
  it("never tells the interviewer to call an answer good", () => {
    for (const warmth of [1, 5, 10])
      for (const pushback of [1, 5, 10])
        for (const escalate of [false, true]) {
          const text = note(
            warmth,
            pushback,
            "PROBE_ACTION",
            escalate,
          ).toLowerCase();
          expect(text).not.toMatch(/praise|compliment|great answer|well done/);
        }
  });
});

/** A seed whose angle roll fires at unpredictability 9-10 (found by search below). */
const FIRING_SEED = (() => {
  for (let turnIndex = 0; turnIndex < 50; turnIndex++) {
    const seed = { sessionId: "t", turnIndex };
    if (
      deliveryLines({ warmth: 5, pushback: 5, unpredictability: 10, seed }, "CHALLENGE_OWNERSHIP")
        .some((l) => l.startsWith("- Angle (required"))
    )
      return seed;
  }
  throw new Error("no firing seed");
})();

describe("unpredictability is decided per turn, in code", () => {
  const angles = (u: number) =>
    Array.from({ length: 200 }, (_, turnIndex) =>
      deliveryLines(
        { warmth: 5, pushback: 5, unpredictability: u, seed: { sessionId: "s", turnIndex } },
        "CHALLENGE_OWNERSHIP",
      ).find((l) => l.startsWith("- Angle (required")),
    ).filter(Boolean) as string[];

  it("fires more often as the dial rises, and never at the bottom", () => {
    expect(angles(1)).toHaveLength(0);
    expect(angles(5).length).toBeLessThan(angles(7).length);
    expect(angles(7).length).toBeLessThan(angles(10).length);
    expect(angles(10).length).toBeGreaterThan(150);
  });

  it("rotates between different kinds of angle", () => {
    expect(new Set(angles(10)).size).toBeGreaterThanOrEqual(5);
  });

  it("is reproducible for the same session and turn", () => {
    expect(angles(10)).toEqual(angles(10));
  });
});

describe("every dial reaches the note at its extremes", () => {
  const dialsAt = (overrides: Partial<Parameters<typeof deliveryLines>[0]>) =>
    deliveryLines({ warmth: 5, pushback: 5, seed: FIRING_SEED, ...overrides }, "CHALLENGE_OWNERSHIP", [
      "helped with",
      "significantly faster",
    ]).join("\n");

  it("adds nothing beyond delivery when every dial is at 5", () => {
    expect(dialsAt({}).split("\n")).toHaveLength(1);
  });

  it("gives 1 and 10 different lines on every dial", () => {
    for (const dial of [
      "strictness",
      "pushback",
      "warmth",
      "pace",
      "probingDepth",
      "unpredictability",
    ] as const) {
      expect(dialsAt({ [dial]: 1 }), dial).not.toEqual(dialsAt({ [dial]: 10 }));
      expect(dialsAt({ [dial]: 1 }), dial).not.toEqual(dialsAt({}));
      expect(dialsAt({ [dial]: 10 }), dial).not.toEqual(dialsAt({}));
    }
  });

  it("hands a deep prober the exact phrases the code found", () => {
    expect(dialsAt({ probingDepth: 10 })).toContain('"helped with", "significantly faster"');
    expect(dialsAt({ probingDepth: 1 })).toContain("do not quote their words");
  });

  it("does not stack a what-if on a move that already opens something new", () => {
    const twist = deliveryLines(
      { warmth: 5, pushback: 5, unpredictability: 10 },
      "PIVOT_TOPIC",
    ).join("\n");
    expect(twist).not.toContain("- Angle:");
  });

  it("counts the friendly opener separately from the question", () => {
    expect(dialsAt({ pace: 10 })).toContain("any friendly opener is not counted");
  });
});
