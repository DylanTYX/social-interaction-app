import { initialsFromName } from "@/shared/lib/format";
import { TILE_ACCENT, tileColorForKey } from "@/shared/lib/tile-colors";
import { cn } from "@/shared/lib/utils";

const SIZES = {
  sm: "h-9 w-9 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
} as const;

/** Someone's initials, in their identity colour. */
export function InitialsAvatar({
  name,
  size = "md",
  shape = "circle",
  tone = "identity",
  className,
}: {
  name: string;
  size?: keyof typeof SIZES;
  shape?: "circle" | "square";
  tone?: "identity" | "you";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center font-display font-semibold text-white",
        shape === "circle" ? "rounded-full" : "rounded-xl",
        SIZES[size],
        tone === "you" ? "bg-navy" : TILE_ACCENT[tileColorForKey(name)],
        className,
      )}
      // The full name is always rendered beside the avatar.
      aria-hidden
    >
      {initialsFromName(name)}
    </div>
  );
}
