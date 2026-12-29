"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { authErrorMessage } from "@/modules/auth/domain/auth-error-message";
import { Field, fieldHintId } from "@/shared/components/ui/field";
import { getSupabaseBrowserClient } from "@/shared/supabase/client";

import { type AuthFeedback, AuthForm, AuthTextField } from "./auth-form";
import { PasswordInput } from "./password-input";

const MIN_PASSWORD_LENGTH = 8;

export function RegisterForm() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showError = (message: string) =>
    setFeedback({ kind: "error", message });

  const handleSubmit = async () => {
    setFeedback(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      showError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await getSupabaseBrowserClient().auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            full_name: `${firstName} ${lastName}`.trim(),
          },
        },
      });
      if (error) {
        showError(authErrorMessage("sign-up", error));
        return;
      }
      // With email confirmation on, Supabase creates the user but no session.
      if (!data.session) {
        setFeedback({
          kind: "info",
          message:
            "Account created. Check your email to confirm your address, then sign in.",
        });
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      showError(authErrorMessage("sign-up", error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthForm
      title="Create account"
      description="Then set up your first mock interview."
      feedback={feedback}
      submitLabel={isSubmitting ? "Creating account…" : "Create account"}
      isSubmitting={isSubmitting}
      onSubmit={() => void handleSubmit()}
      footer={{
        prompt: "Already have an account?",
        label: "Sign in",
        href: "/auth/login",
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <AuthTextField
          id="firstName"
          label="First name"
          autoComplete="given-name"
          placeholder="First name"
          value={firstName}
          onValueChange={setFirstName}
        />
        <AuthTextField
          id="lastName"
          label="Last name"
          autoComplete="family-name"
          placeholder="Last name"
          value={lastName}
          onValueChange={setLastName}
        />
      </div>
      <AuthTextField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onValueChange={setEmail}
      />
      <Field
        label="Password"
        htmlFor="password"
        hint={`Must be at least ${MIN_PASSWORD_LENGTH} characters.`}
      >
        <PasswordInput
          id="password"
          aria-describedby={fieldHintId("password")}
          autoComplete="new-password"
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={MIN_PASSWORD_LENGTH}
        />
      </Field>
    </AuthForm>
  );
}
