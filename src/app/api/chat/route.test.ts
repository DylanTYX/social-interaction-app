import { describe, expect, it, vi } from "vitest";

import {
  ANALYZER_MODEL,
  ANSWER,
  appendTurn,
  callsOf,
  chatRequest,
  deferred,
  EMBEDDING_MODEL,
  getCurrentUser,
  getPreviousMoves,
  getSession,
  GOOD_SCORE,
  handlers,
  installFetch,
  INTERVIEWER_MODEL,
  interviewerMessages,
  listMessages,
  makeSession,
  message,
  OPENING_QUESTION,
  parseSse,
  PERSONA,
  POST,
  readTurn,
  readUntil,
  REPLY,
  REPLY_CHUNKS,
  SESSION_ID,
  sseResponse,
  NOTE_HEADER,
  summaryResponse,
  supabase,
  turn,
  updateSession,
  usageRows,
} from "./route.test-harness";

describe("POST /api/chat — refusing before anything is spent", () => {
  it("rejects an unauthenticated caller before any model call or read", async () => {
    getCurrentUser.mockResolvedValue({ supabase, user: null });
    const fetchSpy = installFetch();

    const response = await POST(turn());

    expect(response.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  it("rejects an over-length answer before any model call", async () => {
    const fetchSpy = installFetch();

    const response = await POST(turn({ userMessage: "x".repeat(10_001) }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: expect.stringContaining("Your answer is too long"),
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(appendTurn).not.toHaveBeenCalled();
  });

  it("rejects a body that is not JSON", async () => {
    const fetchSpy = installFetch();

    const response = await POST(chatRequest("{ not json"));

    expect(response.status).toBe(400);
    const { error } = (await response.json()) as { error: string };
    expect(error).toMatch(/didn't go through/);
    expect(error).not.toMatch(/JSON/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a body over the byte ceiling as 413, before parsing it", async () => {
    const fetchSpy = installFetch();

    const response = await POST(
      chatRequest({ sessionId: SESSION_ID, userMessage: "x".repeat(300_000) }),
    );

    expect(response.status).toBe(413);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a missing session id or a missing answer", async () => {
    const fetchSpy = installFetch();

    expect((await POST(chatRequest({ userMessage: ANSWER }))).status).toBe(400);
    expect((await POST(chatRequest({ sessionId: SESSION_ID }))).status).toBe(
      400,
    );
    expect(
      (await POST(chatRequest({ sessionId: SESSION_ID, userMessage: "   " })))
        .status,
    ).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  it("answers 429 once a user exceeds the per-minute budget", async () => {
    const fetchSpy = installFetch();

    // The limiter counts every request, including ones that then fail
    // validation, so cheap bad requests are enough to fill the window.
    for (let i = 0; i < 60; i += 1) {
      expect((await POST(chatRequest({}))).status).toBe(400);
    }

    const response = await POST(turn());

    expect(response.status).toBe(429);
    expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  it("404s a session that does not exist or is not the caller's", async () => {
    getSession.mockResolvedValue(null);
    const fetchSpy = installFetch();

    const response = await POST(turn());

    expect(response.status).toBe(404);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("refuses a turn on an interview that has already ended", async () => {
    getSession.mockResolvedValue(makeSession({ status: "completed" }));
    const fetchSpy = installFetch();

    const response = await POST(turn());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "This interview has already ended.",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(appendTurn).not.toHaveBeenCalled();
  });

  it("refuses a second opening once the interview has started", async () => {
    const fetchSpy = installFetch();

    const response = await POST(
      chatRequest({
        sessionId: SESSION_ID,
        mode: "opening",
        streamResponse: true,
      }),
    );

    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("POST /api/chat — a scored turn", () => {
  it("streams the reply to the client and persists the turn once, with its analysis", async () => {
    installFetch();

    const { events, done, deltas } = await readTurn(await POST(turn()));

    expect(events[0]).toEqual({
      event: "start",
      data: { status: "streaming" },
    });
    expect(deltas).toBe(REPLY);
    expect(events.at(-1)?.event).toBe("done");
    expect(done).toMatchObject({
      aiMessage: REPLY,
      turnCount: 3,
      analysis: expect.objectContaining({ overallScore: GOOD_SCORE }),
      strategy: expect.any(String),
    });

    expect(appendTurn).toHaveBeenCalledTimes(1);
    const [db, sessionId, userMessage, aiMessage, turnAnalysis] =
      appendTurn.mock.calls[0];
    expect(db).toBe(supabase);
    expect(sessionId).toBe(SESSION_ID);
    expect(userMessage).toBe(ANSWER);
    expect(aiMessage).toBe(REPLY);
    expect(turnAnalysis).toMatchObject({
      analysis: expect.objectContaining({
        overallScore: GOOD_SCORE,
        gaps: ["No measurable outcome"],
      }),
      roundType: "behavioral",
      overallScore: GOOD_SCORE,
      strategy: done?.strategy,
    });
  });

  it("scores the answer against the question it actually answered", async () => {
    installFetch();

    await readTurn(await POST(turn()));

    const [analyzer] = callsOf("analyzer");
    const variable = analyzer.body.messages?.[1].content ?? "";
    expect(variable).toContain(`<<<BEGIN QUESTION>>>\n${OPENING_QUESTION}`);
    expect(variable).toContain(
      `<<<BEGIN ANSWER>>>\n${ANSWER}\n<<<END ANSWER>>>`,
    );
  });

  it("sends the steering note as the very last message to the interviewer", async () => {
    // Measured, not a preference: ahead of the exchange the note was ignored 10
    // times out of 10 on a topic pivot; after it, obeyed 10 out of 10.
    installFetch();

    await readTurn(await POST(turn()));

    const messages = interviewerMessages();
    const last = messages.at(-1);
    expect(last?.role).toBe("system");
    expect(last?.content).toContain(NOTE_HEADER);
    expect(last?.content).toContain("Main gap: No measurable outcome");
    // The answer it steers the reply to sits immediately before it...
    expect(messages.at(-2)).toEqual({ role: "user", content: ANSWER });
    // ...and the note appears nowhere earlier, where it would be outranked.
    expect(
      messages.slice(0, -1).some((m) => m.content.includes(NOTE_HEADER)),
    ).toBe(false);
  });

  it("orders the layers: stable prompt, volatile prompt, transcript, answer, note", async () => {
    installFetch();

    await readTurn(await POST(turn()));

    const messages = interviewerMessages();
    expect(messages.map((m) => m.role)).toEqual([
      "system",
      "system",
      "assistant",
      "user",
      "system",
    ]);
    expect(messages[0].content).toContain("Persona description:");
    expect(messages[1].content).toContain("Conversation so far");
    expect(messages[2]).toEqual({
      role: "assistant",
      content: OPENING_QUESTION,
    });
    // The anti-repeat list rides in the same closing note on an ordinary turn.
    expect(messages[4].content).toContain("Questions you have already asked");
  });

  it("asks the interviewer model for a bounded, cache-keyed, usage-reporting stream", async () => {
    installFetch();

    await readTurn(await POST(turn()));

    const [call] = callsOf("interviewer");
    expect(call.body).toMatchObject({
      model: INTERVIEWER_MODEL,
      stream: true,
      stream_options: { include_usage: true },
      prompt_cache_key: `${SESSION_ID}:${PERSONA.name}:general:behavioral`,
    });
  });

  it("records usage for every model call the turn made, against the session", async () => {
    installFetch();

    await readTurn(await POST(turn()));

    expect(supabase.rpc).toHaveBeenCalledWith(
      "record_llm_usage",
      expect.anything(),
    );
    const rows = usageRows();
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          session_id: SESSION_ID,
          call_site: "interviewer",
          model: INTERVIEWER_MODEL,
          prompt_tokens: 1800,
          completion_tokens: 40,
          cached_tokens: 1536,
        }),
        expect.objectContaining({
          session_id: SESSION_ID,
          call_site: "analyzer",
          model: ANALYZER_MODEL,
          prompt_tokens: 900,
          completion_tokens: 220,
        }),
        expect.objectContaining({
          session_id: SESSION_ID,
          call_site: "embedding",
          model: EMBEDDING_MODEL,
        }),
      ]),
    );
    // One insert for the whole turn, not one per call.
    expect(
      supabase.rpc.mock.calls.filter(([name]) => name === "record_llm_usage"),
    ).toHaveLength(1);
  });

  it("records competency coverage for the question just asked", async () => {
    installFetch();

    await readTurn(await POST(turn()));

    const questionEmbedding = callsOf("embedding").find(
      (call) => call.body.input?.length === 1,
    );
    expect(questionEmbedding?.body.input).toEqual([REPLY]);
    expect(updateSession).toHaveBeenCalledWith(supabase, SESSION_ID, {
      competencyCoverage: expect.objectContaining({
        covered: expect.any(Object),
      }),
    });
  });

  it("does not let a coverage failure touch a turn that already succeeded", async () => {
    installFetch();
    handlers.embedding = () => new Response("upstream down", { status: 503 });

    const { done } = await readTurn(await POST(turn()));

    expect(done?.aiMessage).toBe(REPLY);
    expect(appendTurn).toHaveBeenCalledTimes(1);
    expect(updateSession).not.toHaveBeenCalled();
  });

  it("returns the same turn as JSON on the non-streaming fallback", async () => {
    installFetch();

    const response = await POST(turn({ streamResponse: false }));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toMatchObject({
      aiMessage: REPLY,
      turnCount: 3,
      analysis: expect.objectContaining({ overallScore: GOOD_SCORE }),
    });
    expect(appendTurn).toHaveBeenCalledTimes(1);
    expect(usageRows().length).toBeGreaterThan(0);
  });
});

describe("POST /api/chat — failures after the stream has started", () => {
  it("reports a failed write as an error frame, never as done, and still records usage", async () => {
    installFetch();
    appendTurn.mockRejectedValue(new Error("connection reset"));

    const { events } = await readTurn(await POST(turn()));

    expect(events.map((event) => event.event)).not.toContain("done");
    expect(events.at(-1)).toEqual({
      event: "error",
      data: {
        error: "The interviewer couldn't reply. Try sending that again.",
      },
    });
    // OpenAI billed the reply regardless; `llm_usage` has to say so.
    expect(usageRows()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ call_site: "interviewer" }),
      ]),
    );
  });

  it("does not leak upstream detail when the interviewer model errors", async () => {
    installFetch();
    handlers.interviewer = () =>
      new Response('{"error":{"message":"secret upstream detail"}}', {
        status: 500,
      });

    const response = await POST(turn());
    const text = await response.text();
    const events = parseSse(text);

    expect(events.at(-1)?.event).toBe("error");
    expect(text).not.toContain("secret upstream detail");
    expect(appendTurn).not.toHaveBeenCalled();
  });

  it("finishes and persists the turn when the client disconnects mid-reply", async () => {
    installFetch();
    const rest = deferred();
    handlers.interviewer = () =>
      sseResponse(REPLY_CHUNKS, { holdAfterFirst: rest.promise });

    const response = await POST(turn());
    const reader = response.body!.getReader();
    await readUntil(reader, "delta");
    await reader.cancel();
    rest.resolve();

    // The candidate's answer and the whole reply land, though nobody is
    // listening any more — and the tokens are still accounted for.
    await vi.waitFor(() => expect(usageRows().length).toBeGreaterThan(0));
    expect(appendTurn).toHaveBeenCalledTimes(1);
    expect(appendTurn.mock.calls[0].slice(2, 4)).toEqual([ANSWER, REPLY]);
  });
});

describe("POST /api/chat — work done after the reply", () => {
  const longTranscript = [
    message("assistant", OPENING_QUESTION, 0),
    message("user", "I led a team of four through a re-platform.", 1),
    message("assistant", "What was the hardest trade-off?", 2),
    message("user", "Speed against safety; we chose a dual-write.", 3),
    message("assistant", "How did you know the dual-write was safe?", 4),
  ];

  it("refreshes the rolling summary once the transcript outgrows the verbatim window", async () => {
    installFetch();
    listMessages.mockResolvedValue(longTranscript);
    appendTurn.mockResolvedValue({ turnCount: 8 });

    await readTurn(await POST(turn()));

    expect(callsOf("summary")).toHaveLength(1);
    expect(updateSession).toHaveBeenCalledWith(supabase, SESSION_ID, {
      summary: "- Led a billing migration.",
    });
    expect(usageRows()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ call_site: "summary" }),
      ]),
    );
  });

  it("sends done before the summary is written, so the client is not kept waiting on it", async () => {
    installFetch();
    listMessages.mockResolvedValue(longTranscript);
    appendTurn.mockResolvedValue({ turnCount: 8 });
    const summary = deferred<Response>();
    handlers.summary = () => summary.promise;

    const reader = (await POST(turn())).body!.getReader();
    const events = await readUntil(reader, "done");

    expect(events.find((event) => event.event === "done")?.data.aiMessage).toBe(
      REPLY,
    );
    // The summary call is still outstanding while the client already has its
    // reply.
    expect(callsOf("summary")).toHaveLength(1);
    expect(updateSession).not.toHaveBeenCalledWith(
      supabase,
      SESSION_ID,
      expect.objectContaining({ summary: expect.anything() }),
    );

    summary.resolve(summaryResponse());
    while (!(await reader.read()).done) {
      // drain
    }
    expect(updateSession).toHaveBeenCalledWith(supabase, SESSION_ID, {
      summary: "- Led a billing migration.",
    });
  });

  it("does not let a summary failure take the turn with it", async () => {
    installFetch();
    listMessages.mockResolvedValue(longTranscript);
    appendTurn.mockResolvedValue({ turnCount: 8 });
    handlers.summary = () => new Response("nope", { status: 500 });

    const { events, done } = await readTurn(await POST(turn()));

    expect(done?.aiMessage).toBe(REPLY);
    expect(events.some((event) => event.event === "error")).toBe(false);
    expect(appendTurn).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/chat — the opening greeting", () => {
  it("writes an assistant-only row and spends nothing on scoring", async () => {
    installFetch();
    getSession.mockResolvedValue(makeSession({ turnCount: 0 }));
    listMessages.mockResolvedValue([]);
    appendTurn.mockResolvedValue({ turnCount: 1 });

    const { done } = await readTurn(
      await POST(
        chatRequest({
          sessionId: SESSION_ID,
          mode: "opening",
          streamResponse: true,
        }),
      ),
    );

    expect(done).toMatchObject({
      aiMessage: REPLY,
      turnCount: 1,
      analysis: null,
    });
    expect(appendTurn).toHaveBeenCalledWith(supabase, SESSION_ID, null, REPLY);
    expect(callsOf("analyzer")).toHaveLength(0);
    expect(callsOf("summary")).toHaveLength(0);
    expect(getPreviousMoves).not.toHaveBeenCalled();

    const messages = interviewerMessages();
    expect(messages.map((m) => m.role)).toEqual(["system", "system", "user"]);
    expect(messages[1].content).toContain("Conversation so far: none yet.");
  });
});
