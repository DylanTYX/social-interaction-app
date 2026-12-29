import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";

/** Labels the landing page's mocks repeat from the screens they depict. */
const COPIED_LABELS = [
  "Live coaching",
  "No answers yet",
  "Coach is reviewing your answer…",
  "Your answer…",
  "this answer",
  "Dimension profile",
  "Averaged across this round's scored answers, on the STAR",
  "Overall score",
  "vs last session",
  "STAR average",
  "Your answer, tightened",
  "Your own facts, restructured. You could say this tomorrow.",
];

const SRC = join(process.cwd(), "src");
const LANDING_DIRS = [join("app", "(marketing)"), join("modules", "marketing")];

/** Joins wrapped JSX text and decodes the apostrophe entities it may use. */
function normalise(source: string): string {
  return source.replace(/&apos;|&rsquo;/g, "'").replace(/\s+/g, " ");
}

const components = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .filter((path) => /\.tsx?$/.test(path) && !path.includes(".test."))
  .map((path) => ({
    isLanding: LANDING_DIRS.some((dir) => path.startsWith(dir + sep)),
    text: normalise(readFileSync(join(SRC, path), "utf8")),
  }));

const appSource = components
  .filter((file) => !file.isLanding)
  .map((file) => file.text)
  .join("\n");
const landingSource = components
  .filter((file) => file.isLanding)
  .map((file) => file.text)
  .join("\n");

describe("labels the landing page copies from the app", () => {
  it.each(COPIED_LABELS)("%j appears in both", (label) => {
    expect(appSource.includes(label), "in the app").toBe(true);
    expect(landingSource.includes(label), "on the landing page").toBe(true);
  });
});
