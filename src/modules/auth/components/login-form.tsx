"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import {
  authErrorMessage,
  passwordResetFeedback,
} from "@/modules/auth/domain/auth-error-message";
import { safeRedirectPath } from "@/modules/auth/domain/safe-redirect";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { getSupabaseBrowserClient } from "@/shared/supabase/client";

import { type AuthFeedback, AuthForm, AuthTextField } from "./auth-form";
import { PasswordInput } from "./password-input";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);

  const showError = (error: unknown) =>
    setFeedback({ kind: "error", message: authErrorMessage("sign-in", error) });

  const handleSubmit = async () => {
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const { error } =
        await getSupabaseBrowserClient().auth.signInWithPassword({
          email,
          password,
        });
      if (error) {
        showError(error);
        return;
      }
      router.replace(safeRedirectPath(searchParams.get("redirectTo")));
      router.refresh();
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setFeedback({
        kind: "error",
        message: "Enter your email first, then click forgot password.",
      });
      return;
    }
    setFeedback(null);
    setIsSendingReset(true);
    try {
      const { error } =
        await getSupabaseBrowserClient().auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: `${window.location.origin}/auth/login` },
        );
      setFeedback(passwordResetFeedback(error));
    } catch (error) {
      setFeedback(passwordResetFeedback(error));
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <AuthForm
      title="Sign in"
      description="Pick up where you left off."
      feedback={feedback}
      submitLabel="Sign in"
      pendingLabel="Signing in…"
      isSubmitting={isSubmitting}
      onSubmit={() => void handleSubmit()}
      footer={{
        prompt: "Don't have an account?",
        label: "Create account",
        href: "/auth/register",
      }}
    >
      <AuthTextField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onValueChange={setEmail}
      />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Button
            type="button"
            variant="link"
            size="inline"
            onClick={() => void handleForgotPassword()}
            isPending={isSendingReset}
            pendingLabel="Sending…"
          >
            Forgot password?
          </Button>
        </div>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
    </AuthForm>
  );
}
