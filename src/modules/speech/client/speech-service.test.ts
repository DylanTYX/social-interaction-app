import { describe, expect, it } from "vitest";

import { paceToRatePercent } from "@/modules/speech/domain/speech-voices";

import {
  appendUniqueTranscript,
  extractSpeakableOutsideCode,
  extractSpeakableSentences,
} from "./speech-service";

describe("extractSpeakableSentences", () => {
  it("splits on sentence-ending punctuation", () => {
    const { sentences, rest } = extractSpeakableSentences(
      "Hello there, how are you doing today? I am fine.",
    );

    expect(sentences).toEqual([
      "Hello there, how are you doing today?",
      "I am fine.",
    ]);
    expect(rest).toBe("");
  });

  it("merges a too-short leading fragment into the next sentence", () => {
    const { sentences } = extractSpeakableSentences(
      "Hi. Thanks for joining me today, let's begin.",
    );

    expect(sentences).toEqual([
      "Hi. Thanks for joining me today, let's begin.",
    ]);
  });

  it("emits a short sentence immediately when the floor is zero", () => {
    // Used for the first utterance of a reply, so speech starts sooner.
    const { sentences, rest } = extractSpeakableSentences(
      "Thanks for that. Now walk me thr",
      { minChars: 0 },
    );

    expect(sentences).toEqual(["Thanks for that."]);
    expect(rest).toBe(" Now walk me thr");
  });

  it("still merges that same short opener at the default floor", () => {
    const { sentences } = extractSpeakableSentences(
      "Thanks for that. Now walk me thr",
    );

    expect(sentences).toEqual([]);
  });

  it("does not split on a single newline", () => {
    const { sentences } = extractSpeakableSentences(
      "Line one and some more text\nline two continues here and ends.",
    );

    expect(sentences).toHaveLength(1);
    expect(sentences[0]).toContain("\n");
  });

  it("splits on a paragraph break when there is no sentence punctuation", () => {
    const { sentences } = extractSpeakableSentences(
      "First paragraph with enough length here\n\nSecond paragraph follows on",
      { flush: true },
    );

    expect(sentences).toEqual([
      "First paragraph with enough length here",
      "Second paragraph follows on",
    ]);
  });

  it("prefers a sentence terminator over a paragraph break", () => {
    const { sentences } = extractSpeakableSentences(
      "First paragraph with enough length here\n\nSecond paragraph follows on.",
      { flush: true },
    );

    expect(sentences).toHaveLength(1);
    expect(sentences[0]).toContain("\n\n");
  });

  it("holds an unterminated tail back until flushed", () => {
    const partial = "This sentence has no terminator yet";

    const held = extractSpeakableSentences(partial);
    expect(held.sentences).toEqual([]);
    expect(held.rest).toBe(partial);

    const flushed = extractSpeakableSentences(partial, { flush: true });
    expect(flushed.sentences).toEqual([partial]);
    expect(flushed.rest).toBe("");
  });

  it("returns nothing for an empty buffer", () => {
    expect(extractSpeakableSentences("", { flush: true })).toEqual({
      sentences: [],
      rest: "",
    });
  });

  it("preserves every word of a complete greeting when flushed", () => {
    const greeting =
      "Hi, I'm Sarah Chen, a senior product manager on the payments team. " +
      "I've been here about nine years and I run most of our hiring loops. " +
      "So, tell me about yourself and what brought you to this role?";

    const { sentences, rest } = extractSpeakableSentences(greeting, {
      flush: true,
    });

    expect(rest).toBe("");
    expect(sentences.join(" ").replace(/\s+/g, " ")).toBe(greeting.trim());
  });

  it("still yields one utterance for a greeting with no terminator", () => {
    const greeting = "Right, let's get started — tell me about yourself";

    const { sentences } = extractSpeakableSentences(greeting, { flush: true });

    expect(sentences).toEqual([greeting]);
  });
});

describe("extractSpeakableOutsideCode", () => {
  const reply =
    "The problem is on screen. Take a minute to read it.\n\n```problem\nTwo sum\nnums = [2, 7, 11, 15], target = 9\n```\n\nThink out loud as you go.";

  it("never speaks a fenced block", () => {
    const { sentences, rest } = extractSpeakableOutsideCode(reply, {
      flush: true,
    });

    expect(sentences.join(" ")).not.toMatch(/nums|Two sum|```/);
    expect(sentences).toEqual([
      "The problem is on screen.",
      "Take a minute to read it.",
      "Think out loud as you go.",
    ]);
    expect(rest).toBe("");
  });

  it("speaks the same words when the reply arrives a token at a time", () => {
    let buffer = "";
    const spoken: string[] = [];
    for (let i = 0; i < reply.length; i += 7) {
      buffer += reply.slice(i, i + 7);
      const { sentences, rest } = extractSpeakableOutsideCode(buffer, {
        minChars: 0,
      });
      spoken.push(...sentences);
      // The voice screen measures what was spoken by how much was consumed.
      expect(buffer.endsWith(rest)).toBe(true);
      buffer = rest;
    }
    spoken.push(
      ...extractSpeakableOutsideCode(buffer, { flush: true }).sentences,
    );

    expect(spoken.join(" ")).not.toMatch(/nums|Two sum|`/);
    expect(spoken.join(" ")).toContain("Think out loud as you go.");
  });

  it("holds an unfinished block, and drops it at the end of the stream", () => {
    const open = "Here it is.\n\n```problem\nTwo sum";
    const streaming = extractSpeakableOutsideCode(open);
    expect(streaming.sentences).toEqual(["Here it is."]);
    expect(streaming.rest).toBe("```problem\nTwo sum");

    expect(
      extractSpeakableOutsideCode(open, { flush: true }).sentences,
    ).toEqual(["Here it is."]);
  });

  it("holds a trailing backtick that may open a fence", () => {
    const { rest } = extractSpeakableOutsideCode("Read this. `");
    expect(rest.endsWith("`")).toBe(true);
  });

  it("speaks inline code as words", () => {
    expect(
      extractSpeakableOutsideCode("Use a `HashMap` here.", { flush: true })
        .sentences,
    ).toEqual(["Use a HashMap here."]);
  });
});

describe("appendUniqueTranscript", () => {
  it("appends when there is no overlap", () => {
    expect(appendUniqueTranscript("alpha", "beta")).toBe("alpha beta");
  });

  it("de-duplicates a repeated tail", () => {
    expect(appendUniqueTranscript("hello world", "hello world")).toBe(
      "hello world",
    );
  });

  it("merges a partial suffix/prefix overlap", () => {
    expect(appendUniqueTranscript("hello world", "world today")).toBe(
      "hello world today",
    );
    expect(
      appendUniqueTranscript(
        "I led the launch",
        "led the launch and saw a 12% lift",
      ),
    ).toBe("I led the launch and saw a 12% lift");
  });

  it("matches overlap case-insensitively but preserves original casing", () => {
    expect(
      appendUniqueTranscript("I led the Launch", "LED THE LAUNCH now"),
    ).toBe("I led the Launch now");
  });

  it("handles empty inputs on either side", () => {
    expect(appendUniqueTranscript("", "hello")).toBe("hello");
    expect(appendUniqueTranscript("hello", "")).toBe("hello");
    expect(appendUniqueTranscript("hello", "   ")).toBe("hello");
  });
});

describe("paceToRatePercent", () => {
  it("maps the persona pace dial onto an SSML rate delta", () => {
    expect(paceToRatePercent(5)).toBe(0);
    expect(paceToRatePercent(1)).toBe(-20);
    expect(paceToRatePercent(10)).toBe(25);
  });

  it("falls back to neutral for a missing or non-finite dial", () => {
    expect(paceToRatePercent(undefined)).toBe(0);
    expect(paceToRatePercent(Number.NaN)).toBe(0);
  });
});
