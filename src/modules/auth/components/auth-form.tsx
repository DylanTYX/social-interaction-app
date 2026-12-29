import Link from "next/link";

import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

export interface AuthFeedback {
  kind: "info" | "error";
  message: string;
}

interface AuthFormProps {
  title: string;
  description: string;
  feedback: AuthFeedback | null;
  submitLabel: string;
  /** Replaces `submitLabel` while submitting. */
  pendingLabel: string;
  isSubmitting: boolean;
  onSubmit: () => void;
  footer: { prompt: string; label: string; href: string };
  children: React.ReactNode;
}

/** The frame both the sign-in and create-account forms fill in. */
export function AuthForm({
  title,
  description,
  feedback,
  submitLabel,
  pendingLabel,
  isSubmitting,
  onSubmit,
  footer,
  children,
}: AuthFormProps) {
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
        {title}
      </h1>
      <p className="mt-2 text-base text-muted-foreground">{description}</p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="mt-8 space-y-5"
      >
        {children}
        {feedback && (
          <Alert
            variant={feedback.kind === "error" ? "destructive" : "success"}
            role={feedback.kind === "error" ? "alert" : "status"}
            className="px-3 py-2"
          >
            <AlertDescription>{feedback.message}</AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          size="lg"
          isPending={isSubmitting}
          pendingLabel={pendingLabel}
          className="w-full"
        >
          {submitLabel}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {footer.prompt}{" "}
        <Button asChild variant="link" size="inline">
          <Link href={footer.href}>{footer.label}</Link>
        </Button>
      </p>
    </div>
  );
}

interface AuthTextFieldProps extends Omit<
  React.ComponentProps<typeof Input>,
  "onChange" | "value"
> {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}

/** A required, labelled text input. */
export function AuthTextField({
  id,
  label,
  onValueChange,
  ...props
}: AuthTextFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        required
        className="h-12"
        onChange={(event) => onValueChange(event.target.value)}
        {...props}
      />
    </div>
  );
}
