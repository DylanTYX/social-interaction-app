import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { fieldHintId } from "@/shared/components/ui/field";

const SETUP_DIR = join(process.cwd(), "src/modules/interview/components/setup");

/** Utility classes from `className` attributes, without variant prefixes. */
function classTokens(source: string): string[] {
  const tokens: string[] = [];
  const attribute = /className=(?:"([^"]*)"|\{`([^`]*)`\}|\{"([^"]*)"\})/g;

  for (const match of source.matchAll(attribute)) {
    const value = match[1] ?? match[2] ?? match[3] ?? "";
    for (const token of value.split(/\s+/)) {
      const bare = token.includes(":")
        ? token.slice(token.lastIndexOf(":") + 1)
        : token;
      if (bare) tokens.push(bare);
    }
  }
  return tokens;
}

function setupFiles(): Array<{ name: string; tokens: string[] }> {
  return readdirSync(SETUP_DIR)
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => ({
      name,
      tokens: classTokens(readFileSync(join(SETUP_DIR, name), "utf8")),
    }));
}

describe("the setup wizard's vertical rhythm", () => {
  it("finds files to check", () => {
    // If the folder moved, every check below would pass over an empty list.
    const files = setupFiles();
    expect(files.length).toBeGreaterThanOrEqual(6);
    expect(files.some((file) => file.tokens.length > 0)).toBe(true);
  });

  it("uses no in-between stack values", () => {
    // 8px inside a field, 24px between fields, 32px between sections.
    const banned = ["space-y-3", "space-y-5", "space-y-7", "space-y-9"];

    for (const file of setupFiles()) {
      for (const token of banned) {
        expect(file.tokens, `${file.name} uses ${token}`).not.toContain(token);
      }
    }
  });

  it("does not reintroduce the margins that fought the stack", () => {
    const banned = ["mt-3", "mt-4", "mt-5", "mb-3", "mb-4", "mb-5"];

    for (const file of setupFiles()) {
      for (const token of banned) {
        expect(file.tokens, `${file.name} uses ${token}`).not.toContain(token);
      }
    }
  });

  it("keeps a field's own gap smaller than the gap between fields", () => {
    const tokens = setupFiles().flatMap((file) => file.tokens);
    expect(tokens).toContain("space-y-2");
    expect(tokens).toContain("space-y-6");
  });
});

describe("fieldHintId", () => {
  it("matches the id Field gives its hint, so a control can point at it", () => {
    expect(fieldHintId("role-title")).toBe("role-title-hint");
  });
});
