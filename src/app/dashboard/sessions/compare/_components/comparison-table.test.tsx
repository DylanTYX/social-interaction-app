import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

import { type ComparedSession, ComparisonTable } from "./comparison-table";

function entry(
  roundType: InterviewRoundType,
  overall: number,
  marks: Array<[key: string, label: string, average: number]>,
): ComparedSession {
  return {
    session: {},
    figures: {
      roundType,
      overall,
      criteria: marks.map(([key, label, average]) => ({ key, label, average })),
    },
  } as unknown as ComparedSession;
}

const compare = (first: ComparedSession, second: ComparedSession) =>
  renderToStaticMarkup(<ComparisonTable first={first} second={second} />);

const RELEVANCE = "Answers the question";

it("shows how every mark moved between two of the same type", () => {
  const html = compare(
    entry("behavioral", 60, [["result", "Result", 2]]),
    entry("behavioral", 80, [["result", "Result", 3.5]]),
  );
  expect(html).toContain("+1.0");
  expect(html).toContain("+1.5");
});

it("compares only the shared parts of two different types", () => {
  const html = compare(
    entry("behavioral", 60, [
      ["relevance", RELEVANCE, 3],
      ["result", "Result", 2],
    ]),
    entry("screening", 80, [["relevance", RELEVANCE, 5]]),
  );
  expect(html).toContain("Not compared");
  expect(html).toContain("+2.0");
  expect(html).not.toContain("+1.0");
  expect(html).not.toContain("Result");
});

it("does not match parts that only share a key", () => {
  const html = compare(
    entry("technical_swe", 60, [["communication", "Thinking out loud", 3]]),
    entry("system_design", 80, [["communication", "Clear explanation", 4]]),
  );
  expect(html).not.toContain("<table");
  expect(html).toContain("cannot be compared");
});
