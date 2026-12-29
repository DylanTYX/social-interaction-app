import { describe, expect, it } from "vitest";

import {
  analyzerResponse,
  ANSWER,
  appendTurn,
  callsOf,
  CODE_TIME_UP_NOTE,
  deferred,
  handlers,
  installFetch,
  interviewerMessages,
  never,
  NO_RESPONSE_MESSAGE,
  OPENING_QUESTION,
  POST,
  readTurn,
  REPLY,
  sseResponse,
  STEERING_HEADER,
  turn,
  usageRows,
} from "./route.test-harness";

describe("POST /api/chat — a slow or failing scorer", () => {
  it("starts the reply unsteered when the scorer misses the steering deadline, and still persists its late verdict", async () => {
    installFetch();
    const verdict = deferred<Response>();
    handlers.analyzer = () => verdict.promise;
    handlers.interviewer = () => {
      // By the time the interviewer is called the steering deadline has passed.
      verdict.resolve(analyzerResponse());
      return sseResponse();
    };

    const { done, deltas } = await readTurn(await POST(turn()));

    expect(deltas).toBe(REPLY);
    expect(
      interviewerMessages().some((m) => m.content.includes(STEERING_HEADER)),
    ).toBe(false);

    // Promoted to the turn's verdict, not just the row's: the client drops a
    // turn whose `analysis` or `strategy` is null.
    expect(done?.analysis).toMatchObject({ overallScore: 62 });
    expect(done?.strategy).toEqual(expect.any(String));
    expect(appendTurn).toHaveBeenCalledTimes(1);
    expect(appendTurn.mock.calls[0][4]).toMatchObject({
      overallScore: 62,
      strategy: done?.strategy,
    });
  });

  it("still streams and persists, unscored, when the scorer never answers at all", async () => {
    installFetch();
    handlers.analyzer = () => never<Response>();

    const { done, deltas } = await readTurn(await POST(turn()));

    expect(deltas).toBe(REPLY);
    expect(done).toMatchObject({
      aiMessage: REPLY,
      analysis: null,
      strategy: null,
    });
    expect(appendTurn).toHaveBeenCalledTimes(1);
    expect(appendTurn.mock.calls[0].slice(2)).toEqual([ANSWER, REPLY, null]);
  });

  it("does not fail the turn when the scorer returns HTTP 500", async () => {
    installFetch();
    handlers.analyzer = () => new Response("internal error", { status: 500 });

    const { events, done } = await readTurn(await POST(turn()));

    expect(events.some((event) => event.event === "error")).toBe(false);
    expect(done).toMatchObject({ aiMessage: REPLY, analysis: null });
    expect(appendTurn).toHaveBeenCalledTimes(1);
    expect(appendTurn.mock.calls[0][4]).toBeNull();
    // Unsteered, but still a normal interviewer turn.
    expect(
      interviewerMessages().some((m) => m.content.includes(STEERING_HEADER)),
    ).toBe(false);
  });

  it("does not fail the turn on unparseable scorer output, and still records what it cost", async () => {
    installFetch();
    handlers.analyzer = () => analyzerResponse("{{{");

    const { events, done } = await readTurn(await POST(turn()));

    expect(events.some((event) => event.event === "error")).toBe(false);
    expect(done).toMatchObject({ aiMessage: REPLY, analysis: null });
    expect(appendTurn.mock.calls[0][4]).toBeNull();
    // The call was billed whether or not its reply parsed.
    expect(usageRows()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ call_site: "analyzer", prompt_tokens: 900 }),
      ]),
    );
  });

  it.each([
    ["a refusal in prose", "Sorry, I cannot score that."],
    ["an empty object", "{}"],
  ])(
    "leaves the answer unscored when the scorer returns %s, rather than inventing 50",
    async (_label, content) => {
      installFetch();
      handlers.analyzer = () => analyzerResponse(content);

      const { events, done } = await readTurn(await POST(turn()));

      expect(events.some((event) => event.event === "error")).toBe(false);
      expect(done).toMatchObject({ aiMessage: REPLY, analysis: null });
      expect(appendTurn).toHaveBeenCalledTimes(1);
      expect(appendTurn.mock.calls[0][4]).toBeNull();
      // No "scored 50/100" reaches the interviewer.
      expect(
        interviewerMessages().some((m) => m.content.includes("50/100")),
      ).toBe(false);
    },
  );

  it("does not spend a scoring call on a trivial answer, and steers a re-ask instead", async () => {
    installFetch();

    await readTurn(await POST(turn({ userMessage: "yes" })));

    expect(callsOf("analyzer")).toHaveLength(0);
    const last = interviewerMessages().at(-1);
    expect(last?.role).toBe("system");
    expect(last?.content).toContain(`The candidate's entire reply was: "yes"`);
    expect(appendTurn.mock.calls[0][4]).toBeNull();
  });

  it("treats the timer's placeholder as silence: no score, re-ask the last question", async () => {
    installFetch();

    await readTurn(await POST(turn({ userMessage: NO_RESPONSE_MESSAGE })));

    expect(callsOf("analyzer")).toHaveLength(0);
    const messages = interviewerMessages();
    const last = messages.at(-1);
    expect(last?.role).toBe("system");
    expect(last?.content).toContain(
      "said nothing before the response timer expired",
    );
    expect(last?.content).toContain(
      `Your last message was: "${OPENING_QUESTION}"`,
    );
    // The anti-repeat list would forbid the very re-ask being ordered.
    expect(
      messages.some((m) =>
        m.content.includes("Questions you have already asked"),
      ),
    ).toBe(false);
  });

  it("puts the time's-up note after the steering note on an unfinished code answer", async () => {
    installFetch();
    const code = `\`\`\`python\ndef two_sum(nums, target):\n    seen = {}\n\`\`\`\n${CODE_TIME_UP_NOTE}`;

    await readTurn(await POST(turn({ userMessage: code })));

    const messages = interviewerMessages();
    expect(messages.at(-1)?.content).toContain(
      "Time ran out on this coding answer",
    );
    expect(messages.at(-2)?.content).toContain(STEERING_HEADER);
    expect(messages.at(-3)).toEqual({ role: "user", content: code });
  });
});
