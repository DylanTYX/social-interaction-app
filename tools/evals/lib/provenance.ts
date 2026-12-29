/** Stamps a report with the commit that produced it. */

import { execFileSync } from "node:child_process";

interface Provenance {
  sha: string;
  /** True when the working tree had uncommitted changes. */
  dirty: boolean;
  generatedAt: string;
}

function git(...args: string[]): string | null {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    // No git, or not a repository.
    return null;
  }
}

export function provenance(): Provenance {
  return {
    sha: git("rev-parse", "--short", "HEAD") ?? "unknown",
    // Saved results are not code, so editing them does not count.
    dirty:
      (git(
        "status",
        "--porcelain",
        "--",
        ".",
        ":(exclude)docs/evaluation/results",
      ) ?? "") !== "",
    generatedAt: new Date().toISOString().slice(0, 10),
  };
}

/** One line for the top of a report. */
export function provenanceLine(source: string): string {
  const { sha, dirty, generatedAt } = provenance();
  const state = dirty
    ? `${sha} + uncommitted changes — REGENERATE FROM A CLEAN TREE BEFORE QUOTING`
    : sha;
  return `Generated ${generatedAt} from ${state} by \`${source}\`.`;
}
