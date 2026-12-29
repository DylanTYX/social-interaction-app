/** An error whose message is safe to show on screen. */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

/** A failed request to this app's own API. */
export class ApiError extends UserFacingError {
  constructor(
    message: string,
    readonly status: number,
    readonly ref?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

export const NETWORK_ERROR_MESSAGE =
  "Couldn't reach the server. Check your connection and try again.";

// Chrome, Safari, Firefox, Node and React Native, in that order.
const CONNECTION_FAILURE =
  /failed to fetch|load failed|networkerror|fetch failed|network request failed/i;

/** True when the request got no response at all. */
export function isConnectionFailure(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "AuthRetryableFetchError") return true;
  return typeof message === "string" && CONNECTION_FAILURE.test(message);
}

export function toUserMessage(error: unknown, fallback: string): string {
  if (isConnectionFailure(error)) return NETWORK_ERROR_MESSAGE;
  if (error instanceof UserFacingError) return error.message;
  return fallback;
}
