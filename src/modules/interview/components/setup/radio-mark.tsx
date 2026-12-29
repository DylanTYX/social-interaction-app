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
        "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
        checked ? "border-primary bg-primary" : "border-input bg-card",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-card" />
    </span>
  );
}
