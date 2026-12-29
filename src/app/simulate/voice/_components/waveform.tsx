import { cn } from "@/shared/lib/utils";

/** Bar heights, in percent: tallest in the middle. */
const BARS = [
  18, 28, 22, 40, 34, 55, 42, 70, 58, 84, 66, 100, 78, 92, 60, 100, 74, 88, 62,
  80, 48, 66, 38, 52, 30, 40, 22, 30, 16,
];

/** Moves while the microphone is open. */
export function Waveform({ active }: { active: boolean }) {
  return (
    <div className="flex h-14 items-center justify-center gap-1.5" aria-hidden>
      {BARS.map((height, index) => (
        <span
          key={index}
          className={cn(
            "w-1 rounded-full transition-all duration-300",
            active ? "animate-pulse bg-navy-accent" : "bg-white/20",
          )}
          style={{
            height: active ? `${height}%` : "8%",
            animationDelay: `${(index % 5) * 180}ms`,
          }}
        />
      ))}
    </div>
  );
}
