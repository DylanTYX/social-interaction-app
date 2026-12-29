"use client";

/** Sends a rendering crash to the server log. */
export function reportClientError(
  scope: string,
  error: Error & { digest?: string },
): void {
  try {
    void fetch("/api/client-errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        scope,
        message: error.message,
        digest: error.digest,
        stack: error.stack,
        pathname:
          typeof window === "undefined" ? null : window.location.pathname,
      }),
    }).catch(() => {
      // Offline, blocked or signed out.
    });
  } catch {}

  // Also printed, so the crash is visible during development.
  console.error(`[${scope}] render failed:`, error);
}
