"use client";

import { KeyRound, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useAccountAction } from "@/app/dashboard/settings/_hooks/use-account-action";
import { authErrorMessage } from "@/modules/auth/domain/auth-error-message";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { UserFacingError } from "@/shared/lib/user-facing-error";
import { getSupabaseBrowserClient } from "@/shared/supabase/client";

import { SettingsRow, SettingsRowError } from "./settings-layout";

/** Resetting the password, and signing out of this browser. */
export function SecurityCard({ email }: { email: string }) {
  const router = useRouter();

  const reset = useAccountAction(async () => {
    const { error } =
      await getSupabaseBrowserClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/login`,
      });
    if (error) throw new UserFacingError(authErrorMessage("account", error));
  }, "Couldn't send the reset email. Try again.");

  const handleReset = async () => {
    if (!email) return;
    if (await reset.run()) toast.success("Password reset email sent.");
  };

  const handleSignOut = async () => {
    await getSupabaseBrowserClient().auth.signOut();
    router.replace("/auth/login");
    router.refresh();
  };

  return (
    <Card className="gap-0 divide-y divide-border py-0">
      <SettingsRow
        title="Password"
        description={
          reset.isDone ? (
            <span className="text-success-emphasis">
              Sent. Check your inbox at {email}.
            </span>
          ) : reset.error ? (
            <SettingsRowError>{reset.error}</SettingsRowError>
          ) : (
            <>We email a link to set a new password to {email}.</>
          )
        }
      >
        <Button
          variant="outline"
          onClick={() => void handleReset()}
          disabled={reset.isPending}
        >
          <KeyRound />
          {reset.isPending
            ? "Sending…"
            : reset.isDone
              ? "Send again"
              : "Email me a reset link"}
        </Button>
      </SettingsRow>
      <SettingsRow
        title="Sign out of this browser"
        description="Your interviews and documents stay in your account."
      >
        <Button variant="outline" onClick={() => void handleSignOut()}>
          <LogOut />
          Sign out
        </Button>
      </SettingsRow>
    </Card>
  );
}
