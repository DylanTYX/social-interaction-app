import Link from "next/link";

import { Button } from "@/shared/components/ui/button";

interface Action {
  label: string;
  href?: string;
  onClick?: () => void;
}

/** Shown where a list would be when it is empty or nothing matches. */
export function EmptyStateCard({
  title,
  description,
  primaryAction,
  secondaryAction,
}: {
  title: string;
  description?: string;
  primaryAction?: Action;
  secondaryAction?: Action;
}) {
  return (
    <div className="rounded-xl border border-dashed border-input bg-card px-6 py-10 text-center">
      <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-balance text-muted-foreground">
          {description}
        </p>
      )}
      {(primaryAction || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {primaryAction && <ActionButton action={primaryAction} />}
          {secondaryAction && (
            <ActionButton action={secondaryAction} variant="outline" />
          )}
        </div>
      )}
    </div>
  );
}

function ActionButton({
  action,
  variant = "default",
}: {
  action: Action;
  variant?: "default" | "outline";
}) {
  if (action.href) {
    return (
      <Button variant={variant} asChild>
        <Link href={action.href}>{action.label}</Link>
      </Button>
    );
  }
  return (
    <Button type="button" variant={variant} onClick={action.onClick}>
      {action.label}
    </Button>
  );
}
