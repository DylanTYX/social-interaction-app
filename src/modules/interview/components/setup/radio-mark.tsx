import { cn } from "@/shared/lib/utils";

/** The dot of a radio, for rows that are themselves the control. */
export function RadioMark({
  checked,
  className,
}: {
  checked: boolean;
  className?: string;
}) {
  return (
    <span
      data-slot="radio-mark"
      aria-hidden
      className={cn(
        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
        checked ? "border-primary bg-primary" : "border-input bg-card",
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-card" />
    </span>
  );
}
