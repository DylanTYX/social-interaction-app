import { Spinner } from "@/shared/components/ui/spinner";

/** Shown while the voice screen downloads, then while its session loads. */
export function VoiceLoading() {
  return (
    <div
      role="status"
      className="flex h-dvh flex-col items-center justify-center gap-4 stage px-6 text-center text-white"
    >
      <Spinner className="size-6" />
      <p className="text-base">Starting your interview…</p>
    </div>
  );
}
