import ReactMarkdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

import { PANEL_LABEL } from "@/shared/components/page-header";
import { cn } from "@/shared/lib/utils";

const COMPONENTS: Components = {
  h1: ({ children }) => (
    <h1 className="mb-4 font-display text-xl font-semibold tracking-tight text-foreground last:mb-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-3.5 font-display text-lg font-semibold tracking-tight text-foreground last:mb-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-3 font-display text-base font-semibold tracking-tight text-foreground last:mb-0">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="mb-2 text-sm font-semibold text-foreground last:mb-0">
      {children}
    </h4>
  ),
  h5: ({ children }) => (
    <h5 className="mb-2 text-sm font-semibold text-foreground last:mb-0">
      {children}
    </h5>
  ),
  h6: ({ children }) => (
    <h6 className={cn(PANEL_LABEL, "mb-2 last:mb-0")}>{children}</h6>
  ),
  p: ({ children }) => (
    <p className="mb-4 last:mb-0 leading-relaxed">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="mb-4 list-disc space-y-2 pl-5 last:mb-0">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-4 list-decimal space-y-2 pl-5 last:mb-0">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="mb-4 border-l-2 border-input pl-3 italic text-muted-foreground last:mb-0">
      {children}
    </blockquote>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="font-medium text-primary underline underline-offset-2 hover:text-primary-emphasis"
    >
      {children}
    </a>
  ),
  code: ({ children, className }) => {
    const isInline = !className;

    if (isInline) {
      return (
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">
          {children}
        </code>
      );
    }

    return (
      <code className="block overflow-x-auto rounded-xl bg-foreground px-4 py-3 font-mono text-sm text-background">
        {children}
      </code>
    );
  },
  pre: ({ children }) => (
    <pre className="mb-4 overflow-x-auto rounded-xl bg-foreground p-4 text-sm text-background last:mb-0">
      {children}
    </pre>
  ),
};

/** The interviewer's Markdown, styled for a transcript bubble. */
export function MessageMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkBreaks]}
      components={COMPONENTS}
    >
      {children}
    </ReactMarkdown>
  );
}
