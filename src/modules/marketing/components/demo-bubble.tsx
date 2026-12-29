import { TILE_ACCENT, tileColorForKey } from "@/shared/lib/tile-colors";
import { cn } from "@/shared/lib/utils";

const INTERVIEWER_COLOR = TILE_ACCENT[tileColorForKey("Maya Kim")];

/** One message in the demo, with an optional note under it. */
export function DemoBubble({
  from,
  content,
  typing = false,
  children,
}: {
  from: "interviewer" | "you";
  content: string;
  typing?: boolean;
  children?: React.ReactNode;
}) {
  const isUser = from === "you";
  return (
    <div className={cn("flex flex-col", isUser ? "items-end" : "items-start")}>
      <div
        className={cn(
          "flex max-w-[92%] items-start gap-2.5",
          isUser && "flex-row-reverse",
        )}
      >
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-semibold text-primary-foreground",
            isUser ? "bg-primary" : INTERVIEWER_COLOR,
          )}
          aria-hidden="true"
        >
          {isUser ? "You" : "MK"}
        </span>
        <div
          className={cn(
            "rounded-xl px-3.5 py-2.5 text-sm leading-relaxed shadow-soft",
            isUser
              ? "rounded-tr-sm bg-primary text-primary-foreground"
              : "rounded-tl-sm bg-muted/50 text-foreground",
          )}
        >
          <span
            className={
              typing
                ? "after:ml-0.5 after:inline-block after:h-[1em] after:w-0.5 after:animate-caret after:bg-current after:align-text-bottom after:content-[''] motion-reduce:after:animate-none"
                : undefined
            }
          >
            {content}
          </span>
        </div>
      </div>
      {children && (
        <div className={cn("flex max-w-[92%]", isUser ? "pr-9.5" : "pl-9.5")}>
          {children}
        </div>
      )}
    </div>
  );
}
