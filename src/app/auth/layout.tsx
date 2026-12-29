import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Wordmark } from "@/shared/components/wordmark";

/** A brand panel beside the form; below `lg` only the form shows. */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex xl:p-16">
        <Link href="/" className="self-start">
          <Wordmark
            className="text-2xl"
            accentClassName="text-sidebar-primary"
          />
        </Link>
        <p className="max-w-[15ch] font-display text-[clamp(2.5rem,3.6vw,3.5rem)] leading-[1.04] font-bold tracking-[-0.03em] text-balance">
          Practice with an interviewer who follows up.
        </p>
      </aside>

      <main className="relative flex flex-col items-center justify-center px-6 py-20">
        <Link
          href="/"
          className="absolute top-6 left-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to home
        </Link>
        <div className="w-full max-w-sm">
          <p className="mb-10 lg:hidden">
            <Wordmark
              className="text-2xl text-navy"
              accentClassName="text-primary"
            />
          </p>
          {children}
        </div>
      </main>
    </div>
  );
}
