import { initialsFromName } from "@/shared/lib/format";
import { TILE_COLORS, tileColorForKey } from "@/shared/lib/tile-colors";
import { cn } from "@/shared/lib/utils";

const SIZES = {
  sm: "size-9 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-base",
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
        "flex shrink-0 items-center justify-center font-display font-semibold",
        shape === "circle" ? "rounded-full" : "rounded-xl",
        SIZES[size],
        tone === "you"
          ? "bg-navy text-white"
          : TILE_COLORS[tileColorForKey(name)],
        className,
      )}
      // The full name is always rendered beside the avatar.
      aria-hidden
    >
      {initialsFromName(name)}
    </div>
  );
}
