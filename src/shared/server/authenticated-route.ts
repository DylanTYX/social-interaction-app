import type { SupabaseClient, User } from "@supabase/supabase-js";

import { getCurrentUser } from "@/shared/supabase/server";

import { handleRouteError, unauthorized } from "./errors";
import { enforceRateLimit, RATE_LIMITS } from "./rate-limit";

interface RouteContext<Params> {
  request: Request;
  params: Params;
  supabase: SupabaseClient;
  user: User;
}

interface RouteOptions {
  /** Identifies the handler in server logs, e.g. `GET /api/resumes`. */
  name: string;
  /** Handlers that share a bucket share its budget. */
  bucket: string;
  /** Defaults to `standard`. */
  limit?: keyof typeof RATE_LIMITS;
}

/**
 * Wraps a route handler with what every endpoint needs: a signed-in user, a
 * per-user rate limit, and errors that never leak internals.
 */
export function authenticatedRoute<Params = Record<string, never>>(
  { name, bucket, limit = "standard" }: RouteOptions,
  handler: (context: RouteContext<Params>) => Promise<Response>,
) {
  return async (
    request: Request,
    context?: { params: Promise<Params> },
  ): Promise<Response> => {
    try {
      const { supabase, user } = await getCurrentUser();
      if (!user) return unauthorized();

      const limited = enforceRateLimit(
        `${bucket}:${user.id}`,
        RATE_LIMITS[limit],
      );
      if (limited) return limited;

      const params = (await context?.params) ?? ({} as Params);
      return await handler({ request, params, supabase, user });
    } catch (error) {
      return handleRouteError(name, error);
    }
  };
}
