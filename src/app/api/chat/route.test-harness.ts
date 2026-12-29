import { afterAll, beforeEach, expect, vi } from "vitest";

import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import type { MessageRecord } from "@/modules/sessions/server/message-repository";
import type { SessionRecord } from "@/modules/sessions/server/session-record";

/**
 * Shared setup for the chat route tests, which run a whole turn at the HTTP
 * boundary with the database and OpenAI faked.
 */

const DEADLINE_ENV = [
  "STEER_DEADLINE_MS",
  "PERSIST_DEADLINE_MS",
  "RETRIEVAL_DEADLINE_MS",
] as const;
const savedEnv = Object.fromEntries(
  DEADLINE_ENV.map((key) => [key, process.env[key]]),
);
for (const key of DEADLINE_ENV) process.env[key] = "250";

afterAll(() => {
  for (const key of DEADLINE_ENV) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

export const getCurrentUser = vi.fn();
export const getSession = vi.fn();
export const listMessages = vi.fn();
export const getPreviousTurnSignal = vi.fn();
export const appendTurn = vi.fn();
export const updateSession = vi.fn();
export const countJobDescriptionChunks = vi.fn();
export const listJobDescriptionChunks = vi.fn();
export const retrieveJobDescriptionChunks = vi.fn();
export const getResume = vi.fn();

vi.mock("@/shared/supabase/server", () => ({
  getCurrentUser: () => getCurrentUser(),
}));

vi.mock(
  "@/modules/sessions/server/session-repository",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/modules/sessions/server/session-repository")
      >();
    return {
      ...actual,
      getSession: (...args: unknown[]) => getSession(...args),
      updateSession: (...args: unknown[]) => updateSession(...args),
    };
  },
);

vi.mock("@/modules/sessions/server/message-repository", () => ({
  listMessages: (...args: unknown[]) => listMessages(...args),
  appendTurn: (...args: unknown[]) => appendTurn(...args),
}));

vi.mock("@/modules/sessions/server/turn-analysis-repository", () => ({
  getPreviousTurnSignal: (...args: unknown[]) => getPreviousTurnSignal(...args),
}));

vi.mock("@/modules/documents/server/job-description-chunks", () => ({
  countJobDescriptionChunks: (...args: unknown[]) =>
    countJobDescriptionChunks(...args),
  listJobDescriptionChunks: (...args: unknown[]) =>
    listJobDescriptionChunks(...args),
  retrieveJobDescriptionChunks: (...args: unknown[]) =>
    retrieveJobDescriptionChunks(...args),
}));

vi.mock(
  "@/modules/documents/server/resume-repository",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/modules/documents/server/resume-repository")
      >();
    return {
      ...actual,
      getResume: (...args: unknown[]) => getResume(...args),
    };
  },
);

export const { POST } = await import("./route");
export const { ANALYZER_MODEL, EMBEDDING_MODEL, INTERVIEWER_MODEL } =
  await import("@/shared/llm/models");
export const { NO_RESPONSE_MESSAGE, CODE_TIME_UP_NOTE } =
  await import("@/modules/interview/domain/chat-contract");

export const SESSION_ID = "44444444-4444-4444-8444-444444444444";
export const JD_ID = "55555555-5555-4555-8555-555555555555";
export const RESUME_ID = "66666666-6666-4666-8666-666666666666";

export const OPENING_QUESTION =
  "Tell me about a time you led a project through a difficult change.";
export const ANSWER =
  "I led the migration of our billing service to a new provider. I planned the cut-over, ran the dual-write period and handled the rollback plan.";
export const REPLY_CHUNKS = ["What did the ", "rollback plan ", "look like?"];
export const REPLY = REPLY_CHUNKS.join("");

export const STEERING_HEADER = "Interviewer notes for your next question";

export const PERSONA: PersonaConfig = {
  name: "Sam Okafor",
  nationality: "British",
  industry: "Fintech",
  seniority: "Engineering Manager",
  communicationStyle: "direct",
  strictness: 6,
  warmth: 5,
  pace: 5,
  pushback: 5,
  probingDepth: 5,
  unpredictability: 1,
  questioningStyle: "conversational",
  yearsExperience: 12,
  personalityTraits: ["analytical"],
  boundaries: [],
  interestAreas: ["delivery"],
};

export function makeSession(
  overrides: Partial<SessionRecord> = {},
): SessionRecord {
  return {
    id: SESSION_ID,
    practiceMode: "text",
    scenarioValue: "general",
    scenarioTitle: "Engineering lead interview",
    scenarioDescription: "A behavioural round for a senior engineering role.",
    personaId: null,
    jobDescriptionId: null,
    resumeId: null,
    personaName: PERSONA.name,
    personaConfig: PERSONA,
    status: "in_progress",
    summary: null,
    turnCount: 1,
    scoredTurnCount: null,
    averageScore: null,
    durationMinutes: null,
    metrics: null,
    launchMeta: null,
    loopId: null,
    loopProgress: null,
    competencyCoverage: null,
    title: null,
    tags: [],
    pinned: false,
    notes: null,
    archivedAt: null,
    startedAt: "2026-11-01T10:00:00.000Z",
    endedAt: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

export function message(
  role: "user" | "assistant",
  content: string,
  turnIndex: number,
): MessageRecord {
  return {
    id: `m-${turnIndex}`,
    role,
    content,
    turnIndex,
    createdAt: "2026-11-01T10:00:00.000Z",
  };
}

/** What a well-behaved analyzer returns. */
export const GOOD_ANALYSIS = {
  starAnalysis: {
    situation: { present: true, quality: 7, context: "billing migration" },
    task: { present: true, quality: 6, clarity: "own the cut-over" },
    action: {
      present: true,
      quality: 6,
      specificity: 6,
      ownership: 7,
      summary: "planned and ran the cut-over",
    },
    result: { present: false, quality: 0, quantified: false, impact: "" },
  },
  specificityMetrics: {
    hasStakeholders: false,
    vaguenessScore: 4,
    concreteExamples: 1,
  },
  confidenceIndicators: { assertivenessScore: 7, clarity: 7 },
  responseQuality: {
    isRelevant: true,
    addressesExplicitly: true,
    depthLevel: "moderate",
    thinkingVisible: true,
  },
  strengths: ["Clear personal ownership of the cut-over"],
  gaps: ["No measurable outcome"],
  followupTopics: ["impact of the migration"],
  overallScore: 62,
};

type CallKind = "interviewer" | "analyzer" | "summary" | "embedding";
type OutgoingBody = Record<string, unknown> & {
  messages?: Array<{ role: string; content: string }>;
  input?: string[];
};
type Handler = (body: OutgoingBody) => Response | Promise<Response>;

export let handlers: Record<CallKind, Handler>;
export let calls: Array<{ kind: CallKind; body: OutgoingBody }>;

function classify(url: string, body: OutgoingBody): CallKind {
  if (url.endsWith("/v1/embeddings")) return "embedding";
  if (body.stream === true) return "interviewer";
  if (body.prompt_cache_key === "summary") return "summary";
  if (String(body.prompt_cache_key ?? "").startsWith("analyzer:")) {
    return "analyzer";
  }
  throw new Error(`Unexpected fetch in test: ${url}`);
}

export function installFetch() {
  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (input, init) => {
      const url = String(input);
      const body = JSON.parse(String(init?.body ?? "{}")) as OutgoingBody;
      const kind = classify(url, body);
      calls.push({ kind, body });
      return handlers[kind](body);
    });
}

export const callsOf = (kind: CallKind) =>
  calls.filter((call) => call.kind === kind);
export const interviewerMessages = () => {
  const [call] = callsOf("interviewer");
  expect(call, "the interviewer model was never called").toBeDefined();
  return call.body.messages ?? [];
};

const encoder = new TextEncoder();
const sseFrame = (payload: unknown) => `data: ${JSON.stringify(payload)}\n\n`;
const INTERVIEWER_USAGE = {
  prompt_tokens: 1800,
  completion_tokens: 40,
  prompt_tokens_details: { cached_tokens: 1536 },
};

/**
 * A streamed completion, the way OpenAI sends one: deltas, then a usage frame
 * with no choices, then `[DONE]`.
 */
export function sseResponse(
  chunks: string[] = REPLY_CHUNKS,
  options: { holdAfterFirst?: Promise<void> } = {},
): Response {
  const frames = [
    ...chunks.map((chunk) =>
      sseFrame({ choices: [{ delta: { content: chunk } }] }),
    ),
    sseFrame({ choices: [], usage: INTERVIEWER_USAGE }),
    "data: [DONE]\n\n",
  ];
  const [first, ...rest] = frames;
  const half = Math.floor(first.length / 2);

  return new Response(
    new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(encoder.encode(first.slice(0, half)));
        controller.enqueue(encoder.encode(first.slice(half)));
        if (options.holdAfterFirst) await options.holdAfterFirst;
        for (const frame of rest) controller.enqueue(encoder.encode(frame));
        controller.close();
      },
    }),
    { status: 200, headers: { "Content-Type": "text/event-stream" } },
  );
}

export function analyzerResponse(
  content: string = JSON.stringify(GOOD_ANALYSIS),
) {
  return Response.json({
    choices: [{ message: { content }, finish_reason: "stop" }],
    usage: { prompt_tokens: 900, completion_tokens: 220 },
  });
}

export function summaryResponse(summary = "- Led a billing migration.") {
  return Response.json({
    choices: [{ message: { content: summary }, finish_reason: "stop" }],
    usage: { prompt_tokens: 400, completion_tokens: 60 },
  });
}

function embeddingResponse(body: OutgoingBody) {
  const inputs = body.input ?? [];
  return Response.json({
    data: inputs.map(() => ({ embedding: new Array(1536).fill(0.01) })),
    usage: { prompt_tokens: 12 * inputs.length },
  });
}

export function deferred<T = void>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

export const never = <T>() => new Promise<T>(() => {});

export function chatRequest(body: unknown): Request {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

export const turn = (overrides: Record<string, unknown> = {}) =>
  chatRequest({
    sessionId: SESSION_ID,
    userMessage: ANSWER,
    streamResponse: true,
    ...overrides,
  });

interface SseEvent {
  event: string;
  data: Record<string, unknown>;
}

export function parseSse(text: string): SseEvent[] {
  return text
    .split("\n\n")
    .filter((block) => block.trim())
    .map((block) => ({
      event: /^event: (.*)$/m.exec(block)?.[1] ?? "",
      data: JSON.parse(/^data: (.*)$/m.exec(block)?.[1] ?? "null"),
    }));
}

export async function readTurn(response: Response) {
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("text/event-stream");
  const events = parseSse(await response.text());
  const done = events.find((event) => event.event === "done");
  const deltas = events
    .filter((event) => event.event === "delta")
    .map((event) => event.data.chunk)
    .join("");
  return { events, done: done?.data, deltas };
}

/** Read until a named event arrives, leaving the rest of the stream unread. */
export async function readUntil(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  eventName: string,
): Promise<SseEvent[]> {
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) throw new Error(`Stream ended before "${eventName}"`);
    text += decoder.decode(value, { stream: true });
    const events = parseSse(text.slice(0, text.lastIndexOf("\n\n") + 2));
    if (events.some((event) => event.event === eventName)) return events;
  }
}

export let supabase: { rpc: ReturnType<typeof vi.fn> };
let userCounter = 0;

/** The `record_llm_usage` rows, i.e. what reaches the `llm_usage` table. */
export function usageRows(): Array<Record<string, unknown>> {
  const flushes = supabase.rpc.mock.calls.filter(
    ([name]) => name === "record_llm_usage",
  );
  return flushes.flatMap(([, args]) => (args as { p_rows: [] }).p_rows);
}

beforeEach(() => {
  vi.restoreAllMocks();
  for (const mock of [
    getCurrentUser,
    getSession,
    listMessages,
    getPreviousTurnSignal,
    appendTurn,
    updateSession,
    countJobDescriptionChunks,
    listJobDescriptionChunks,
    retrieveJobDescriptionChunks,
    getResume,
  ]) {
    mock.mockReset();
  }

  // The turn-timing line and the route's own warnings are expected noise.
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});

  supabase = { rpc: vi.fn(async () => ({ data: null, error: null })) };
  // A fresh user per test: the rate limiter is process-wide and keyed by user,
  // so one shared id would trip it partway through this file.
  userCounter += 1;
  getCurrentUser.mockResolvedValue({
    supabase,
    user: { id: `chat-user-${userCounter}` },
  });

  getSession.mockResolvedValue(makeSession());
  listMessages.mockResolvedValue([message("assistant", OPENING_QUESTION, 0)]);
  getPreviousTurnSignal.mockResolvedValue({ strategy: null, nextFocus: null });
  appendTurn.mockResolvedValue({ turnCount: 3 });
  updateSession.mockResolvedValue({ id: SESSION_ID });
  countJobDescriptionChunks.mockResolvedValue(0);
  listJobDescriptionChunks.mockResolvedValue([]);
  retrieveJobDescriptionChunks.mockResolvedValue([]);
  getResume.mockResolvedValue(null);

  calls = [];
  handlers = {
    interviewer: () => sseResponse(),
    analyzer: () => analyzerResponse(),
    summary: () => summaryResponse(),
    embedding: (body) => embeddingResponse(body),
  };

  process.env.OPENAI_API_KEY = "test-key";
});
