import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

/** The one thing a page wants you to notice, on navy. */
export function SpotlightBanner({
  leading,
  title,
  actions,
  className,
  children,
  ...props
}: Omit<ComponentProps<"section">, "title"> & {
  /** Sits before the text, such as a large number. */
  leading?: ReactNode;
  title: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section
      data-slot="spotlight-banner"
      className={cn(
        "flex flex-col gap-5 rounded-2xl bg-navy p-6 text-white sm:p-8 md:flex-row md:items-center md:gap-10",
        className,
      )}
      {...props}
    >
      {leading}
      <div className="min-w-0 flex-1">
        <h2 className="max-w-xl font-display text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">
          {title}
        </h2>
        {children && (
          <div className="mt-2.5 max-w-xl leading-relaxed text-white/75">
            {children}
          </div>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row md:flex-col print:hidden">
          {actions}
        </div>
      )}
    </section>
  );
}
