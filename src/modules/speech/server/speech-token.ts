import { ClientVisibleError } from "@/shared/server/errors";

/** Azure's tokens last ten minutes; this leaves a margin. */
const TOKEN_LIFETIME_SECONDS = 9 * 60;

/** Mint a short-lived Azure Speech token, so the browser never sees the key. */
export async function issueSpeechToken(): Promise<{
  token: string;
  region: string;
  expiresInSeconds: number;
}> {
  const subscriptionKey = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;

  if (!subscriptionKey || !region) {
    throw new Error(
      "AZURE_SPEECH_KEY and/or AZURE_SPEECH_REGION are not set in the server environment.",
    );
  }

  const response = await fetch(
    `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issuetoken`,
    {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": subscriptionKey,
        "Content-Length": "0",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      "[GET /api/speech-token] Azure rejected the token request:",
      response.status,
      detail,
    );
    throw new ClientVisibleError(
      "Speech service is unavailable right now.",
      502,
    );
  }

  return {
    token: await response.text(),
    region,
    expiresInSeconds: TOKEN_LIFETIME_SECONDS,
  };
}
