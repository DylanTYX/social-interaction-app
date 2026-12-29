import { describe, expect, it } from "vitest";

import { countAnswers, isNonAnswer } from "./answers";
import { NO_RESPONSE_MESSAGE } from "./chat-contract";

const ask = { role: "assistant", content: "What happened next?" } as const;
const say = (content: string) => ({ role: "user", content }) as const;
const ANSWER = say("I rewrote the retry logic and tested it.");

describe("isNonAnswer", () => {
  it.each(["", "yes", "I'm ready", "ok.", NO_RESPONSE_MESSAGE])(
    "treats %j as nothing to mark",
    (message) => expect(isNonAnswer(message)).toBe(true),
  );

  it("marks a short but real answer", () => {
    expect(isNonAnswer("I used a hash map.")).toBe(false);
  });
});

describe("countAnswers", () => {
  it("counts real answers", () => {
    expect(countAnswers([ask, ANSWER, ask, ANSWER])).toEqual({
      answered: 2,
      reAsk: false,
    });
  });

  it("asks again after a first non-answer, without using up the question", () => {
    expect(countAnswers([ask, ANSWER, ask, say("yes")])).toEqual({
      answered: 1,
      reAsk: true,
    });
  });

  it("uses the question up on a second one, so an interview always ends", () => {
    expect(countAnswers([ask, say("yes"), ask, say("ok")])).toEqual({
      answered: 1,
      reAsk: false,
    });
  });

  it("does not count a re-asked question twice when it is then answered", () => {
    expect(countAnswers([ask, say("yes"), ask, ANSWER])).toEqual({
      answered: 1,
      reAsk: false,
    });
  });

  it("starts at nothing", () => {
    expect(countAnswers([ask])).toEqual({ answered: 0, reAsk: false });
  });
});
