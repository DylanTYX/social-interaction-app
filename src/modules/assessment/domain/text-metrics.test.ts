import { describe, expect, it } from "vitest";

import { analyzeText, detectBehavioralSignals } from "./text-metrics";

describe("analyzeText", () => {
  it("counts words", () => {
    expect(analyzeText("I led the migration").wordCount).toBe(4);
    expect(analyzeText("   ").wordCount).toBe(0);
    expect(analyzeText("").wordCount).toBe(0);
  });

  it("counts hedges", () => {
    const m = analyzeText("I think it was maybe a scaling issue, sort of.");
    expect(m.hesitationMarkers).toBe(3); // "I think", "maybe", "sort of"
  });

  it("counts contrastive qualifiers", () => {
    const m = analyzeText("It worked, but latency rose. However, we shipped.");
    expect(m.qualificationCount).toBe(2);
  });

  it("counts self-corrections", () => {
    const m = analyzeText("We used Redis — actually, sorry, I mean Memcached.");
    expect(m.revisionsCount).toBe(3);
  });

  it("finds metrics and sets hasMetrics with them", () => {
    const m = analyzeText("Cut p99 by 40% and saved $12k across 3 services.");
    expect(m.metricCount).toBeGreaterThan(0);
    expect(m.hasMetrics).toBe(true);
  });

  it("reports no metrics for a purely qualitative answer", () => {
    const m = analyzeText("I improved the process and the team was happier.");
    expect(m.metricCount).toBe(0);
    expect(m.hasMetrics).toBe(false);
  });

  it("detects timeframes in several shapes", () => {
    expect(analyzeText("It took three months.").hasTimeframes).toBe(true);
    expect(analyzeText("We shipped in 2023.").hasTimeframes).toBe(true);
    expect(analyzeText("Within 2 weeks.").hasTimeframes).toBe(true);
    expect(analyzeText("We deploy weekly.").hasTimeframes).toBe(true);
    expect(analyzeText("I fixed the bug.").hasTimeframes).toBe(false);
  });

  it("ignores fenced code when counting prose", () => {
    const withCode = analyzeText(
      "Here is my approach.\n```js\nlet x = 5; // actually maybe 10\nconst y = 42;\n```\nThat is O(n).",
    );
    expect(withCode.hesitationMarkers).toBe(0);
    expect(withCode.revisionsCount).toBe(0);
    // Only the "n" in O(n) remains.
    expect(withCode.metricCount).toBe(0);
  });

  it("ignores inline code spans too", () => {
    expect(analyzeText("Use `maybe_flag = 3` here.").hesitationMarkers).toBe(0);
  });

  it("is case-insensitive", () => {
    expect(analyzeText("MAYBE. However, ACTUALLY.").hesitationMarkers).toBe(1);
    expect(analyzeText("MAYBE. However, ACTUALLY.").qualificationCount).toBe(1);
    expect(analyzeText("MAYBE. However, ACTUALLY.").revisionsCount).toBe(1);
  });

  it("does not treat ordinals as metrics", () => {
    expect(analyzeText("The first thing I did was listen.").hasMetrics).toBe(
      false,
    );
  });
});

describe("analyzer merge defaults (documented contract)", () => {
  it("keeps counted fields separate from judged ones", () => {
    const m = analyzeText("I cut latency by 40% over three months.");
    expect(m.hasMetrics).toBe(true);
    expect(m.hasTimeframes).toBe(true);
    expect(m.wordCount).toBe(8);
  });
});

describe("detectBehavioralSignals", () => {
  const types = (text: string) =>
    detectBehavioralSignals(text).signals.map((s) => s.type);
  const signal = (text: string, type: string) =>
    detectBehavioralSignals(text).signals.find((s) => s.type === type);

  it("flags diffuse ownership and quotes the exact phrases", () => {
    const found = signal(
      "I was involved in the migration and helped with the backend.",
      "OWNERSHIP_AMBIGUOUS",
    );
    expect(found?.markers).toEqual(["was involved in", "helped with"]);
  });

  it("flags a collective decision only when no singular decision appears", () => {
    expect(types("We decided to move to Kafka.")).toContain(
      "DECISION_OWNER_UNCLEAR",
    );
    expect(types("I proposed Kafka and we decided to adopt it.")).not.toContain(
      "DECISION_OWNER_UNCLEAR",
    );
  });

  it("treats a leadership claim as a claim to verify, not a reward", () => {
    expect(types("I led the migration.")).toContain(
      "LEADERSHIP_CLAIM_UNVERIFIED",
    );
  });

  it("flags outright blame but not a described constraint", () => {
    expect(types("The delay wasn't my fault, they didn't deliver.")).toContain(
      "EXTERNAL_ATTRIBUTION",
    );
    expect(
      types("The vendor API had a two-week lead time, so I built a stub."),
    ).not.toContain("EXTERNAL_ATTRIBUTION");
  });

  it("flags unquantified impact only when the answer holds no number", () => {
    expect(types("It made the API significantly faster.")).toContain(
      "IMPACT_UNQUANTIFIED",
    );
    expect(
      types("It was significantly faster — p95 went from 800ms to 250ms."),
    ).not.toContain("IMPACT_UNQUANTIFIED");
  });

  it("flags a technical claim without mechanism or measurement", () => {
    expect(types("I optimized the database.")).toContain(
      "TECHNICAL_CLAIM_UNVERIFIED",
    );
    expect(types("I optimized the database by adding an index.")).not.toContain(
      "TECHNICAL_CLAIM_UNVERIFIED",
    );
    expect(
      types("I optimized the database, cutting p95 by 40%."),
    ).not.toContain("TECHNICAL_CLAIM_UNVERIFIED");
  });

  it("flags a stated lesson as a probe trigger", () => {
    expect(types("I learned to communicate earlier.")).toContain(
      "LEARNING_UNVERIFIED",
    );
  });

  it("counts the we-problem context without scoring it", () => {
    const result = detectBehavioralSignals(
      "We built the service. We shipped it. I wrote the tests.",
    );
    expect(result.firstPersonPlural).toBe(2);
    expect(result.firstPersonSingular).toBe(1);
  });

  it("stays silent on a strong evidence-bearing answer", () => {
    const strong =
      "I noticed our API latency had increased by roughly 40%. I profiled the endpoint, identified an unindexed query, and reduced p95 latency from 800ms to 250ms.";
    expect(types(strong)).toEqual([]);
  });

  it("ignores code blocks", () => {
    expect(types("```js\n// we decided to helped with\nfoo();\n```")).toEqual(
      [],
    );
  });

  it("handles empty input", () => {
    const result = detectBehavioralSignals("");
    expect(result.signals).toEqual([]);
    expect(result.firstPersonSingular).toBe(0);
  });
});
