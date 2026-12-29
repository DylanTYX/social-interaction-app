"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import { toUserMessage } from "@/shared/lib/user-facing-error";
import { getSupabaseBrowserClient } from "@/shared/supabase/client";

export interface CurrentUserState {
  user: User | null;
  status: "loading" | "ready";
  /** Set when the auth check itself failed, which is not being signed out. */
  error: string | null;
}

/**
 * Reads the current Supabase user from the browser client and keeps it in sync
 * with Supabase auth state changes.
 */
export function useCurrentUser(): CurrentUserState {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const supabase = getSupabaseBrowserClient();

    void supabase.auth
      .getUser()
      .then(({ data }) => {
        if (cancelled) return;
        setUser(data.user);
        setError(null);
        setStatus("ready");
      })
      // Callers show a skeleton while loading, so a failure must still settle.
      .catch((err: unknown) => {
        if (cancelled) return;
        console.warn("Could not read the current user:", err);
        setUser(null);
        setError(toUserMessage(err, "Couldn't check that you are signed in."));
        setStatus("ready");
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setError(null);
      setStatus("ready");
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  return { user, status, error };
}

/** Best-effort display name for the navbar / settings UI. */
export function getDisplayName(user: User | null): string {
  if (!user) return "You";
  const meta = user.user_metadata ?? {};
  const fullName =
    typeof meta.full_name === "string" ? meta.full_name.trim() : "";
  if (fullName) return fullName;

  const firstName =
    typeof meta.first_name === "string" ? meta.first_name.trim() : "";
  const lastName =
    typeof meta.last_name === "string" ? meta.last_name.trim() : "";
  if (firstName || lastName) return `${firstName} ${lastName}`.trim();

  if (user.email) return user.email.split("@")[0] ?? user.email;
  return "You";
}
