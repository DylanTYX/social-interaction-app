"use client";

import dynamic from "next/dynamic";

import { VoiceLoading } from "./_components/voice-loading";

/** Browser-only: it needs a microphone, a speaker and the Azure Speech SDK. */
const VoiceInterview = dynamic(() => import("./_components/voice-interview"), {
  ssr: false,
  loading: () => <VoiceLoading />,
});

export default function VoiceSimulatePage() {
  return <VoiceInterview />;
}
