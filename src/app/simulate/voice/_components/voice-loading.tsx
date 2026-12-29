import { Loader2 } from "lucide-react";

/** Shown while the voice screen downloads, then while its session loads. */
export function VoiceLoading() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-navy px-6 text-center text-white">
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="text-base">Starting your interview…</p>
    </div>
  );
}
