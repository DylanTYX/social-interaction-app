"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { useAccountAction } from "@/app/dashboard/settings/_hooks/use-account-action";
import { authErrorMessage } from "@/modules/auth/domain/auth-error-message";
import { getDisplayName } from "@/modules/auth/hooks/use-current-user";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { InlineError } from "@/shared/components/inline-error";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Field } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { UserFacingError } from "@/shared/lib/user-facing-error";
import { getSupabaseBrowserClient } from "@/shared/supabase/client";

interface Name {
  first: string;
  last: string;
}

function readName({ user_metadata: meta }: User): Name {
  return {
    first: typeof meta?.first_name === "string" ? meta.first_name : "",
    last: typeof meta?.last_name === "string" ? meta.last_name : "",
  };
}

function trimName({ first, last }: Name): Name {
  return { first: first.trim(), last: last.trim() };
}

/** "3 Aug 2026", or null when the account date is missing or unreadable. */
function formatJoined(createdAt: string | undefined): string | null {
  if (!createdAt) return null;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Who you are signed in as, and the name the app uses for you. */
export function ProfileCard({ user }: { user: User }) {
  const router = useRouter();
  const [name, setName] = useState(() => readName(user));
  const [savedName, setSavedName] = useState(name);

  // The account can change under the form, in another tab or by saving here.
  const [syncedUser, setSyncedUser] = useState(user);
  if (syncedUser !== user) {
    setSyncedUser(user);
    setName(readName(user));
    setSavedName(readName(user));
  }

  const trimmed = trimName(name);
  const fullName = `${trimmed.first} ${trimmed.last}`.trim();
  const hasChanged =
    trimmed.first !== savedName.first.trim() ||
    trimmed.last !== savedName.last.trim();

  const save = useAccountAction(async () => {
    const { error } = await getSupabaseBrowserClient().auth.updateUser({
      data: {
        first_name: trimmed.first,
        last_name: trimmed.last,
        full_name: fullName,
      },
    });
    if (error) throw new UserFacingError(authErrorMessage("account", error));
  }, "Couldn't save your profile. Try again.");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!(await save.run())) return;
    setSavedName(trimmed);
    toast.success("Profile saved");
    router.refresh();
  };

  const email = user.email ?? "";
  const shownName = fullName || getDisplayName(user);
  const joined = formatJoined(user.created_at);

  return (
    <Card className="gap-0 py-0">
      <div className="flex items-center gap-4 border-b border-border px-5 py-4">
        <InitialsAvatar name={shownName} size="lg" tone="you" />
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold tracking-tight text-foreground">
            {shownName}
          </p>
          <p className="truncate text-sm text-muted-foreground">{email}</p>
          {joined && (
            <p className="text-xs text-muted-foreground">Joined {joined}</p>
          )}
        </div>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)}>
        <div className="space-y-6 px-5 py-5">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Field label="First name" htmlFor="firstName">
              <Input
                id="firstName"
                autoComplete="given-name"
                value={name.first}
                onChange={(event) =>
                  setName({ ...name, first: event.target.value })
                }
              />
            </Field>
            <Field label="Last name" htmlFor="lastName">
              <Input
                id="lastName"
                autoComplete="family-name"
                value={name.last}
                onChange={(event) =>
                  setName({ ...name, last: event.target.value })
                }
              />
            </Field>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Email</p>
            <p className="mt-2 text-sm text-foreground/80">{email}</p>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              You sign in with this address. It can&apos;t be changed here.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-5 py-4">
          {save.error ? (
            <InlineError className="mr-auto text-destructive-emphasis">
              {save.error}
            </InlineError>
          ) : (
            hasChanged && (
              <p className="mr-auto text-sm text-muted-foreground">
                Unsaved changes
              </p>
            )
          )}
          <Button
            type="submit"
            disabled={!hasChanged}
            isPending={save.isPending}
            pendingLabel="Saving…"
          >
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}
