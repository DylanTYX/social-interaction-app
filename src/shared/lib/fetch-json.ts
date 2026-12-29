import { ApiError, GENERIC_ERROR_MESSAGE } from "./user-facing-error";

/**
 * Throws an `ApiError` with the server's own message when the request failed.
 */
export async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw await apiErrorFrom(response);
  return JSON.parse(await response.text()) as T;
}

/** For callers whose successful response is not JSON, such as a stream. */
export async function apiErrorFrom(response: Response): Promise<ApiError> {
  const text = await response.text().catch(() => "");
  let message =
    response.status === 401
      ? "Your session has expired. Sign in again."
      : GENERIC_ERROR_MESSAGE;
  let ref: string | undefined;
  try {
    const parsed = JSON.parse(text) as {
      error?: string;
      ref?: string;
      hint?: string;
    };
    if (typeof parsed?.error === "string" && parsed.error) {
      message = parsed.error;
    }
    // For the developer. The server only sends `hint` outside production.
    if (typeof parsed?.hint === "string") console.warn(parsed.hint);
    if (typeof parsed?.ref === "string") {
      ref = parsed.ref;
      message = `${message} (ref ${ref})`;
    }
  } catch {
    // Not JSON, such as a proxy's HTML error page: keep the generic message.
  }
  return new ApiError(message, response.status, ref);
}
