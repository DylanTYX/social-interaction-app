import { describe, expect, it } from "vitest";

import type { SessionRecord } from "@/modules/sessions/server/session-record";

import {
  analyzerResponse,
  ANSWER,
  appendTurn,
  callsOf,
  CODE_TIME_UP_NOTE,
  deferred,
  getSession,
  GOOD_SCORE,
  handlers,
  installFetch,
  interviewerMessages,
  listMessages,
  makeSession,
  message,
  never,
  NO_RESPONSE_MESSAGE,
  OPENING_QUESTION,
  POST,
  readTurn,
  REPLY,
  sseResponse,
  NOTE_HEADER,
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
    const note = interviewerMessages().at(-1)?.content;
    expect(note).toContain(NOTE_HEADER);
    expect(note).not.toContain("Main gap");

    // Promoted to the turn's verdict, not just the row's: the client drops a
    // turn whose `analysis` or `strategy` is null.
    expect(done?.analysis).toMatchObject({ overallScore: GOOD_SCORE });
    expect(done?.strategy).toEqual(expect.any(String));
    expect(appendTurn).toHaveBeenCalledTimes(1);
    expect(appendTurn.mock.calls[0][4]).toMatchObject({
      overallScore: GOOD_SCORE,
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
    const note = interviewerMessages().at(-1)?.content;
    expect(note).toContain(NOTE_HEADER);
    expect(note).not.toContain("Main gap");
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
    "leaves the answer unscored when the scorer returns %s, rather than inventing a score",
    async (_label, content) => {
      installFetch();
      handlers.analyzer = () => analyzerResponse(content);

      const { events, done } = await readTurn(await POST(turn()));

      expect(events.some((event) => event.event === "error")).toBe(false);
      expect(done).toMatchObject({ aiMessage: REPLY, analysis: null });
      expect(appendTurn).toHaveBeenCalledTimes(1);
      expect(appendTurn.mock.calls[0][4]).toBeNull();
      expect(interviewerMessages().at(-1)?.content).not.toContain("Main gap");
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
    expect(messages.at(-2)?.content).toContain(NOTE_HEADER);
    expect(messages.at(-3)).toEqual({ role: "user", content: code });
  });

  it("moves on after a second non-answer in a row instead of asking a third time", async () => {
    installFetch();
    listMessages.mockResolvedValue([
      message("assistant", OPENING_QUESTION, 0),
      message("user", NO_RESPONSE_MESSAGE, 1),
      message("assistant", "Can you hear me? Tell me about that project.", 2),
    ]);

    const { done } = await readTurn(
      await POST(turn({ userMessage: NO_RESPONSE_MESSAGE })),
    );

    expect(callsOf("analyzer")).toHaveLength(0);
    expect(interviewerMessages().at(-1)?.content).toContain(
      "no real answer to this question twice",
    );
    expect(done?.progress).toMatchObject({ answered: 1 });
  });
});

describe("POST /api/chat — the last answer", () => {
  /** A round of four questions, with this many answered already. */
  const fourQuestionRound = (answered: number, nextRound?: string) => {
    const round = (title: string) => ({
      id: title,
      title,
      type: "behavioral",
      durationMinutes: 8,
    });
    getSession.mockResolvedValue(
      makeSession({
        launchMeta: {
          interviewLoop: {
            enabled: Boolean(nextRound),
            currentRoundIndex: 0,
            rounds: ["Behavioural", ...(nextRound ? [nextRound] : [])].map(
              round,
            ),
          },
        } as unknown as SessionRecord["launchMeta"],
      }),
    );
    listMessages.mockResolvedValue([
      message("assistant", OPENING_QUESTION, 0),
      ...Array.from({ length: answered }, (_, index) => [
        message("user", ANSWER, index * 2 + 1),
        message("assistant", "And what came next?", index * 2 + 2),
      ]).flat(),
    ]);
  };

  it("scores it, then closes the interview instead of asking again", async () => {
    installFetch();
    fourQuestionRound(3);

    const { done } = await readTurn(await POST(turn()));

    const note = interviewerMessages().at(-1)?.content;
    expect(note).toContain("Do not ask another question");
    expect(note).toContain("the team will be in touch");
    expect(done?.progress).toEqual({ answered: 4, total: 4 });
    expect(done?.analysis).toMatchObject({ overallScore: GOOD_SCORE });
    // No move followed it.
    expect(done?.strategy).toBeNull();
    expect(appendTurn.mock.calls[0][4]).toMatchObject({ strategy: null });
  });

  it("does not make the closing line wait for the score", async () => {
    installFetch();
    fourQuestionRound(3);
    const verdict = deferred<Response>();
    handlers.analyzer = () => verdict.promise;
    handlers.interviewer = () => {
      verdict.resolve(analyzerResponse());
      return sseResponse();
    };

    const { done } = await readTurn(await POST(turn()));

    expect(done?.analysis).toMatchObject({ overallScore: GOOD_SCORE });
  });

  it("names the next interview of a full day", async () => {
    installFetch();
    fourQuestionRound(3, "Coding");

    await readTurn(await POST(turn()));

    expect(interviewerMessages().at(-1)?.content).toContain('for "Coding"');
  });

  it("tells the interviewer when it is about to ask its last question", async () => {
    installFetch();
    fourQuestionRound(2);

    await readTurn(await POST(turn()));

    expect(interviewerMessages().at(-1)?.content).toContain(
      "This is your last question",
    );
  });
});
