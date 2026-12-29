"use client";

import { Suspense } from "react";

import { TextInterview } from "./_components/text-interview";
import { TextInterviewLoading } from "./_components/text-interview-loading";

export default function ChatSimulatePage() {
  return (
    <Suspense fallback={<TextInterviewLoading />}>
      <TextInterview />
    </Suspense>
  );
}
