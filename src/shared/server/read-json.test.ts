import { describe, expect, it } from "vitest";

import { ClientVisibleError } from "./errors";
import { MAX_JSON_BODY_BYTES, readJsonBody } from "./read-json";

function jsonRequest(body: string, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/x", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

describe("readJsonBody", () => {
  it("parses a normal body", async () => {
    const parsed = await readJsonBody<{ userMessage: string }>(
      jsonRequest(JSON.stringify({ userMessage: "hello" })),
    );
    expect(parsed.userMessage).toBe("hello");
  });

  it("rejects on Content-Length before reading anything", async () => {
    const request = jsonRequest("{}", {
      "content-length": String(MAX_JSON_BODY_BYTES + 1),
    });

    await expect(readJsonBody(request)).rejects.toBeInstanceOf(
      ClientVisibleError,
    );
  });

  it("rejects an oversize body whose Content-Length is absent", async () => {
    // A chunked request declares no length, so only the stream count catches it.
    const oversize = JSON.stringify({ blob: "x".repeat(2000) });

    await expect(
      readJsonBody(jsonRequest(oversize), 512),
    ).rejects.toBeInstanceOf(ClientVisibleError);
  });

  it("reports a 413 rather than a generic 400 when too large", async () => {
    await expect(
      readJsonBody(jsonRequest(JSON.stringify({ a: "x".repeat(600) })), 128),
    ).rejects.toMatchObject({ status: 413 });
  });

  it("reports malformed JSON as a 400, not a crash", async () => {
    await expect(readJsonBody(jsonRequest("{not json"))).rejects.toMatchObject({
      status: 400,
    });
  });

  it("accepts a body exactly at the limit", async () => {
    const body = JSON.stringify({ a: "x" });
    const parsed = await readJsonBody<{ a: string }>(
      jsonRequest(body),
      Buffer.byteLength(body),
    );
    expect(parsed.a).toBe("x");
  });
});
