import type { ReactNode } from "react";

/** One question of the setup page. */
export function SetupQuestion({
  title,
  id,
  action,
  children,
}: {
  title: string;
  /** Names the control that answers it. */
  id: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2
          id={id}
          className="font-display text-lg font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
