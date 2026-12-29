import { describe, expect, it } from "vitest";

import {
  formatCodeAnswer,
  isCodeLanguage,
  parseCodeAnswer,
} from "./code-answer";

describe("formatCodeAnswer / parseCodeAnswer", () => {
  it("round-trips code and language", () => {
    const code = "def solve(n):\n    return n * 2";
    const parsed = parseCodeAnswer(formatCodeAnswer(code, "python"));

    expect(parsed?.language).toBe("python");
    expect(parsed?.code).toBe(code);
    expect(parsed?.note).toBe("");
  });

  it("round-trips an accompanying note", () => {
    const parsed = parseCodeAnswer(
      formatCodeAnswer("SELECT 1;", "sql", "  Assuming one row per user.  "),
    );

    expect(parsed?.note).toBe("Assuming one row per user.");
    expect(parsed?.code).toBe("SELECT 1;");
  });

  it("separates prose written on both sides of the fence", () => {
    const parsed = parseCodeAnswer(
      "My approach:\n\n```python\npass\n```\n\nThe complexity is O(n).",
    );

    expect(parsed?.note).toBe("My approach:\n\nThe complexity is O(n).");
  });

  it("returns null for a prose answer, leaving normal turns untouched", () => {
    expect(parseCodeAnswer("I led a team of four engineers.")).toBeNull();
    expect(parseCodeAnswer("")).toBeNull();
  });

  it("reports an unknown fence language as null rather than guessing", () => {
    const parsed = parseCodeAnswer("```haskell\nmain = pure ()\n```");
    expect(parsed?.language).toBeNull();
    expect(parsed?.code).toBe("main = pure ()");
  });

  it("preserves blank lines and indentation inside the block", () => {
    const code = "class A:\n\n    def b(self):\n        pass";
    expect(parseCodeAnswer(formatCodeAnswer(code, "python"))?.code).toBe(code);
  });
});

describe("isCodeLanguage", () => {
  it("accepts supported languages and rejects others", () => {
    expect(isCodeLanguage("python")).toBe(true);
    expect(isCodeLanguage("typescript")).toBe(true);
    expect(isCodeLanguage("brainfuck")).toBe(false);
  });
});
