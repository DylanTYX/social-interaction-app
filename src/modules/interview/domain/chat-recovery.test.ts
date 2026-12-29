import {
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";

import { recoverPersistedOpening, recoverPersistedTurn } from "./chat-recovery";

const SESSION_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ANSWER = "I led the migration and owned the rollback plan.";
const REPLY = "What would you have done differently?";

type Msg = { role: string; content: string };

const STORED_SESSION = { turnCount: 5, summary: "- Discussed a migration." };

function resumeReply(
  messages: Msg[],
  session: {
    turnCount?: number;
    summary?: string | null;
  } | null = STORED_SESSION,
) {
  return Response.json(session ? { messages, session } : { messages });
}

let fetchSpy: MockInstance<typeof fetch>;

beforeEach(() => {
  vi.restoreAllMocks();
  fetchSpy = vi.spyOn(globalThis, "fetch");
});

describe("recoverPersistedTurn", () => {
  const landed: Msg[] = [
    { role: "assistant", content: "Tell me about a migration." },
    { role: "user", content: ANSWER },
    { role: "assistant", content: REPLY },
  ];

  it("adopts the stored reply when the transcript ends with this answer and a reply to it", async () => {
    fetchSpy.mockResolvedValue(resumeReply(landed));

    const turn = await recoverPersistedTurn(SESSION_ID, ANSWER);

    expect(fetchSpy).toHaveBeenCalledWith(
      `/api/sessions/${SESSION_ID}/resume`,
      {
        cache: "no-store",
      },
    );
    expect(turn).toEqual({
      aiMessage: REPLY,
      turnCount: 5,
      summary: "- Discussed a migration.",
      analysis: null,
      strategy: null,
      decisionReason: null,
      confidence: null,
      shouldEscalate: null,
      shouldSlowDown: null,
      followupSummary: null,
      microFeedback: null,
    });
  });

  it("matches the answer regardless of surrounding whitespace", async () => {
    // The route trims the answer before storing it.
    fetchSpy.mockResolvedValue(resumeReply(landed));

    const turn = await recoverPersistedTurn(SESSION_ID, `  ${ANSWER}\n`);

    expect(turn?.aiMessage).toBe(REPLY);
  });

  it("falls back to the message count when the session block is missing", async () => {
    fetchSpy.mockResolvedValue(resumeReply(landed, null));

    const turn = await recoverPersistedTurn(SESSION_ID, ANSWER);

    expect(turn).toMatchObject({ turnCount: 3, summary: null });
  });

  it("encodes the session id into the path", async () => {
    fetchSpy.mockResolvedValue(resumeReply(landed));

    await recoverPersistedTurn("../admin?x=1", ANSWER);

    expect(fetchSpy.mock.calls[0][0]).toBe(
      "/api/sessions/..%2Fadmin%3Fx%3D1/resume",
    );
  });

  it("reports nothing when the turn did not land", async () => {
    fetchSpy.mockResolvedValue(
      resumeReply([
        { role: "user", content: "An earlier answer." },
        { role: "assistant", content: "Tell me about a migration." },
      ]),
    );

    expect(await recoverPersistedTurn(SESSION_ID, ANSWER)).toBeNull();
  });

  it("does not adopt a reply to a different answer", async () => {
    fetchSpy.mockResolvedValue(
      resumeReply([
        { role: "user", content: "Something else entirely." },
        { role: "assistant", content: REPLY },
      ]),
    );

    expect(await recoverPersistedTurn(SESSION_ID, ANSWER)).toBeNull();
  });

  it("does not adopt a transcript that ends on the candidate's own answer", async () => {
    fetchSpy.mockResolvedValue(
      resumeReply([
        { role: "assistant", content: "Tell me about a migration." },
        { role: "user", content: ANSWER },
      ]),
    );

    expect(await recoverPersistedTurn(SESSION_ID, ANSWER)).toBeNull();
  });

  it("reports nothing for a transcript too short to hold a turn", async () => {
    fetchSpy.mockResolvedValueOnce(
      resumeReply([{ role: "assistant", content: REPLY }]),
    );
    expect(await recoverPersistedTurn(SESSION_ID, ANSWER)).toBeNull();

    fetchSpy.mockResolvedValueOnce(Response.json({}));
    expect(await recoverPersistedTurn(SESSION_ID, ANSWER)).toBeNull();
  });

  it("reports nothing when the resume endpoint refuses", async () => {
    for (const status of [401, 404, 429, 500]) {
      fetchSpy.mockResolvedValueOnce(
        Response.json({ error: "no" }, { status }),
      );
      expect(await recoverPersistedTurn(SESSION_ID, ANSWER)).toBeNull();
    }
  });

  it("swallows a network failure or a body that is not JSON", async () => {
    fetchSpy.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await recoverPersistedTurn(SESSION_ID, ANSWER)).toBeNull();

    fetchSpy.mockResolvedValueOnce(new Response("<html>proxy error</html>"));
    expect(await recoverPersistedTurn(SESSION_ID, ANSWER)).toBeNull();
  });
});

describe("recoverPersistedOpening", () => {
  it("returns the greeting when exactly one assistant message is stored", async () => {
    fetchSpy.mockResolvedValue(
      resumeReply([
        { role: "assistant", content: "  Hi, I'm Sam. Shall we start?\n" },
      ]),
    );

    expect(await recoverPersistedOpening(SESSION_ID)).toBe(
      "Hi, I'm Sam. Shall we start?",
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      `/api/sessions/${SESSION_ID}/resume`,
      {
        cache: "no-store",
      },
    );
  });

  it("reports nothing when the opening did not land", async () => {
    fetchSpy.mockResolvedValue(resumeReply([]));

    expect(await recoverPersistedOpening(SESSION_ID)).toBeNull();
  });

  it("reports nothing once the interview has moved past the opening", async () => {
    // More than one message means the interview is already under way.
    fetchSpy.mockResolvedValue(
      resumeReply([
        { role: "assistant", content: "Hello." },
        { role: "user", content: "Hi." },
      ]),
    );

    expect(await recoverPersistedOpening(SESSION_ID)).toBeNull();
  });

  it("does not treat a lone user message or a blank greeting as an opening", async () => {
    fetchSpy.mockResolvedValueOnce(
      resumeReply([{ role: "user", content: "Hi." }]),
    );
    expect(await recoverPersistedOpening(SESSION_ID)).toBeNull();

    fetchSpy.mockResolvedValueOnce(
      resumeReply([{ role: "assistant", content: "   " }]),
    );
    expect(await recoverPersistedOpening(SESSION_ID)).toBeNull();
  });

  it("reports nothing on a refusal or a network failure", async () => {
    fetchSpy.mockResolvedValueOnce(
      Response.json({ error: "no" }, { status: 404 }),
    );
    expect(await recoverPersistedOpening(SESSION_ID)).toBeNull();

    fetchSpy.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await recoverPersistedOpening(SESSION_ID)).toBeNull();
  });
});
