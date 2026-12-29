import { STAR_KEYS } from "@/modules/assessment/domain/report-insights";

/** Safe reads of analysis JSON saved in the database. */

type Json = Record<string, unknown>;

export function asObject(value: unknown): Json | null {
  return value && typeof value === "object" ? (value as Json) : null;
}

export function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function starPart(star: unknown, key: string): Json | null {
  return asObject(asObject(star)?.[key]);
}

/**
 * False when the model left the STAR scores out, which stores every part as
 * absent, zero and empty.
 */
export function starJudged(star: unknown): boolean {
  return STAR_KEYS.some(([, key]) => {
    const block = starPart(star, key);
    if (!block) return false;
    return Object.values(block).some(
      (value) =>
        value === true ||
        (typeof value === "number" && value > 0) ||
        (typeof value === "string" && value.trim() !== ""),
    );
  });
}
