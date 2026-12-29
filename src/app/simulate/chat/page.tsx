"use client";

import { Suspense } from "react";

import {
  TextInterview,
  TextInterviewLoading,
} from "./_components/text-interview";

export default function ChatSimulatePage() {
  return (
    <Suspense fallback={<TextInterviewLoading />}>
      <TextInterview />
    </Suspense>
  );
}
