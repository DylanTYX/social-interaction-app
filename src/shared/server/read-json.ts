import { ClientVisibleError } from "./errors";
import { readCappedBody } from "./read-body";

/** Room for a 10k-character answer plus its delivery notes. */
export const MAX_JSON_BODY_BYTES = 256 * 1024;

export async function readJsonBody<T>(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<T> {
  const body = await readCappedBody(
    request,
    maxBytes,
    "Request body is too large.",
  );
  if (!body) return (await request.json()) as T;

  try {
    return JSON.parse(new TextDecoder().decode(body)) as T;
  } catch {
    throw new ClientVisibleError("Request body is not valid JSON.");
  }
}
