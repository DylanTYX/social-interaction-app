import { NETWORK_ERROR_MESSAGE, UserFacingError } from "./user-facing-error";

/** `fetch` throws a TypeError when the request got no response at all. */
export function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError;
}

/** `fetch`, retried once when the request got no response. */
export async function fetchWithRetry(
  input: RequestInfo | URL,
  init?: RequestInit,
  retryDelayMs = 400,
): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (error) {
    if (!isNetworkError(error)) throw error;

    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));

    try {
      return await fetch(input, init);
    } catch (retryError) {
      if (isNetworkError(retryError))
        throw new UserFacingError(NETWORK_ERROR_MESSAGE);
      throw retryError;
    }
  }
}
