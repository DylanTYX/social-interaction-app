import { describe, expect, it } from "vitest";

import type { DialLevel } from "@/modules/personas/domain/dials";
import type { AnswerScoreRow } from "@/modules/sessions/domain/answer-score";
import type { DeliverySnapshot } from "@/modules/sessions/domain/delivery";
import type { SessionLaunchMeta } from "@/modules/sessions/domain/session-launch-meta";

import {
  compareRecent,
  MIN_ANSWERS_TO_COMPARE,
  MIN_ANSWERS_TO_NAME_WEAKEST,
  sessionRoundType,
  summariseAnswers,
  summariseDelivery,
} from "./progress-insights";

/** A marked behavioural answer, with every part at 3 unless told otherwise. */
function answer(
  levels: Partial<Record<string, number | null>> = {},
  overrides: Partial<AnswerScoreRow> = {},
): AnswerScoreRow {
  return {
    roundType: "behavioral",
    analysis: {
      criteria: { relevance: 3, situation: 3, action: 3, result: 3, ...levels },
    },
    notes: [],
    ...overrides,
  };
}

const times = <T>(count: number, make: () => T): T[] =>
  Array.from({ length: count }, make);

function launch(type: string, currentRoundIndex = 0): SessionLaunchMeta {
  return {
    interviewLoop: {
      enabled: false,
      currentRoundIndex,
      rounds: [{ type }, { type: "hr" }],
    },
  } as unknown as SessionLaunchMeta;
}

describe("sessionRoundType", () => {
  it("reads the active round, as the chat route does", () => {
    expect(sessionRoundType({ launchMeta: launch("system_design") })).toBe(
      "system_design",
    );
    expect(sessionRoundType({ launchMeta: launch("system_design", 1) })).toBe(
      "hr",
    );
  });

  it("falls back to behavioural, as the analyzer does", () => {
    expect(sessionRoundType({})).toBe("behavioral");
    expect(sessionRoundType({ launchMeta: launch("not-a-type") })).toBe(
      "behavioral",
    );
  });
});

describe("compareRecent", () => {
  const points = (scores: number[], challenge: DialLevel = "medium") =>
    scores.map((score) => ({ score, challenge }));

  it("says nothing below two groups of four", () => {
    expect(
      compareRecent(points(Array(MIN_ANSWERS_TO_COMPARE - 1).fill(70))),
    ).toBeNull();
  });

  it("compares the last group with the one before it", () => {
    const result = compareRecent(
      points([50, 50, 50, 50, 50, 60, 60, 60, 60, 60]),
    );
    expect(result).toMatchObject({ window: 5, recentAverage: 60, change: 10 });
    expect(result?.difficultyShift).toBeNull();
  });

  it("names a change of interviewer that could explain the change of score", () => {
    const easier = points([70, 70, 70, 70], "low");
    const tougher = points([62, 62, 62, 62], "high");
    expect(compareRecent([...easier, ...tougher])?.difficultyShift).toBe(
      "tougher",
    );
    expect(compareRecent([...tougher, ...easier])?.difficultyShift).toBe(
      "gentler",
    );
  });
});

describe("summariseAnswers", () => {
  it("groups answers by the rubric they were marked on, in rubric order", () => {
    const summary = summariseAnswers([
      answer(),
      {
        roundType: "technical_swe",
        analysis: { criteria: { edgeCases: 2, approach: 4 } },
        notes: [],
      },
      answer({}, { roundType: null }),
    ]);
    const labels = (type: string) =>
      summary
        .find((round) => round.roundType === type)
        ?.criteria.map((criterion) => criterion.label);

    expect(summary[0]).toMatchObject({ roundType: "behavioral", answers: 2 });
    expect(labels("behavioral")).toEqual([
      "Answers the question",
      "Situation and task",
      "Your own actions",
      "Result",
    ]);
    expect(labels("technical_swe")).toEqual(["Approach", "Edge cases"]);
  });

  it("names the weakest part only with enough answers and no tie", () => {
    const low = () => answer({ result: 2 });
    const weakest = (rows: AnswerScoreRow[]) =>
      summariseAnswers(rows)[0].weakest;
    expect(weakest(times(MIN_ANSWERS_TO_NAME_WEAKEST - 1, low))).toBeNull();
    expect(weakest(times(MIN_ANSWERS_TO_NAME_WEAKEST, low))).toMatchObject({
      label: "Result",
      average: 2,
    });
    expect(
      weakest(times(4, () => answer({ situation: 2, result: 2 }))),
    ).toBeNull();
  });

  it("counts the answers that clearly missed a part", () => {
    const [{ criteria }] = summariseAnswers([
      answer({ result: 1 }),
      answer({ result: 2 }),
      answer({ result: null }),
      answer(),
    ]);
    expect(criteria.find(({ key }) => key === "result")).toMatchObject({
      missed: 2,
      answers: 3,
    });
  });

  it("compares newer answers with older ones only with enough of both", () => {
    // Newest first.
    const rows = [
      ...times(4, () => answer({ result: 4 })),
      ...times(4, () => answer({ result: 2 })),
    ];
    const change = (from: AnswerScoreRow[]) =>
      summariseAnswers(from)[0].criteria.find(({ key }) => key === "result")
        ?.change;
    expect(rows).toHaveLength(MIN_ANSWERS_TO_COMPARE);
    expect(change(rows)).toBe(2);
    expect(change(rows.slice(1))).toBeNull();
  });

  it("keeps the newest distinct notes", () => {
    const [summary] = summariseAnswers([
      answer({}, { notes: ["No number on the result.", "Too long."] }),
      answer(
        {},
        { notes: ["no number on the result.", "Vague on your role."] },
      ),
    ]);
    expect(summary.notes).toEqual([
      "No number on the result.",
      "Too long.",
      "Vague on your role.",
    ]);
  });

  it("survives oddly shaped rows", () => {
    expect(
      summariseAnswers([
        { roundType: "behavioral", analysis: "nope", notes: 3 },
      ])[0],
    ).toMatchObject({ criteria: [], weakest: null, notes: [] });
  });
});

describe("summariseDelivery", () => {
  const spoken = (
    minute: number,
    words: number,
    seconds: number,
    fillers: number,
    pauses = 0,
  ): DeliverySnapshot => ({
    wpm: Math.round((words / seconds) * 60),
    wordCount: words,
    durationSeconds: seconds,
    fillerCount: fillers,
    longPauseCount: pauses,
    recordedAt: new Date(Date.UTC(2026, 8, 1, 10, minute)).toISOString(),
  });

  it("is null with nothing saved", () => {
    expect(summariseDelivery([])).toBeNull();
  });

  it("pools by length rather than averaging answers equally", () => {
    const summary = summariseDelivery([
      spoken(1, 10, 5, 1),
      spoken(2, 290, 115, 2),
    ]);
    // 3 fillers in 300 words; averaging the two answers equally would give 5.3.
    expect(summary?.recent.fillersPer100).toBe(1);
    expect(summary?.recent.fillerLabel).toBe("clean");
    expect(summary?.earlier).toBeNull();
  });

  it("compares the recent answers with the ones before once there are enough", () => {
    const earlier = Array.from({ length: 4 }, (_, i) =>
      spoken(i, 100, 40, 8, 2),
    );
    const recent = Array.from({ length: 4 }, (_, i) =>
      spoken(10 + i, 100, 40, 1, 0),
    );
    const summary = summariseDelivery([...recent, ...earlier]);
    expect(summary?.recent).toMatchObject({
      answers: 4,
      fillersPer100: 1,
      longPausesPerAnswer: 0,
    });
    expect(summary?.earlier).toMatchObject({
      fillersPer100: 8,
      longPausesPerAnswer: 2,
      fillerLabel: "frequent",
    });
    expect(summary?.since).toBe(earlier[0].recordedAt);
  });

  it("does not time answers too short to judge pace", () => {
    const summary = summariseDelivery([spoken(1, 3, 1, 0)]);
    expect(summary?.recent.wpm).toBeNull();
    expect(summary?.recent.paceLabel).toBeNull();
  });
});
