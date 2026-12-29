import { cn } from "@/shared/lib/utils";

/** Bar heights, in percent. */
const BARS = [30, 55, 80, 45, 95, 60, 35, 75, 100, 65, 40, 85, 50, 70, 30];

/** Moves while the microphone is open. */
export function Waveform({ active }: { active: boolean }) {
  return (
    <div className="flex h-10 items-center justify-center gap-1" aria-hidden>
      {BARS.map((height, index) => (
        <span
          key={index}
          className={cn(
            "w-1 rounded-full transition-all duration-300",
            active ? "animate-pulse bg-sidebar-primary" : "bg-white/20",
          )}
          style={{
            height: active ? `${height}%` : "12%",
            animationDelay: `${(index % 5) * 180}ms`,
          }}
        />
      ))}
    </div>
  );
}
