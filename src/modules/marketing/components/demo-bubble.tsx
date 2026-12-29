import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { cn } from "@/shared/lib/utils";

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
          isUser && "justify-end",
        )}
      >
        {!isUser && <InitialsAvatar name="Maya Kim" size="sm" />}
        <div
          className={cn(
            "text-sm leading-relaxed text-foreground",
            isUser
              ? "rounded-2xl rounded-br-md bg-secondary px-4 py-2.5"
              : "pt-2",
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
        <div className={cn("flex max-w-[92%]", isUser ? "" : "pl-11.5")}>
          {children}
        </div>
      )}
    </div>
  );
}
