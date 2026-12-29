import { jsonrepair } from "jsonrepair";

function extractJsonPayload(raw: string): string {
  const trimmed = raw.trim();

  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) return fenced[1].trim();

  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last > first) return trimmed.slice(first, last + 1);

  return trimmed;
}

/**
 * Parses a model's JSON reply, which may be fenced, wrapped in prose or
 * slightly malformed. Throws when it cannot be repaired.
 */
export function parseModelJson(raw: string): {
  value: unknown;
  repaired: boolean;
} {
  const payload = extractJsonPayload(raw);
  try {
    return { value: JSON.parse(payload), repaired: false };
  } catch {
    return { value: JSON.parse(jsonrepair(payload)), repaired: true };
  }
}
