import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

/** Shown while the voice screen downloads, then while its session loads. */
export function VoiceLoading() {
  return (
    <div className="flex h-dvh items-center justify-center bg-muted/50 px-6">
      <Card className="w-full max-w-96">
        <CardHeader>
          <CardTitle className="text-lg">
            Starting your voice interview…
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Connecting your microphone and the interviewer&apos;s voice.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
