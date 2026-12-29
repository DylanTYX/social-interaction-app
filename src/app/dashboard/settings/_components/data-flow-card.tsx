import type { ReactNode } from "react";

import { Card } from "@/shared/components/ui/card";

function DataFlowRow({
  term,
  children,
}: {
  term: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
      <dt className="text-sm font-medium text-foreground">{term}</dt>
      <dd className="text-sm leading-relaxed text-muted-foreground">
        {children}
      </dd>
    </div>
  );
}

/** Who receives the user's data, and what for. */
export function DataFlowCard() {
  return (
    <Card className="gap-0 py-0">
      <dl className="divide-y divide-border">
        <DataFlowRow term="OpenAI">
          Receives your answers, job descriptions and resumes to write
          questions, scores and coaching. Under the API terms it does not train
          on them, but they do leave this app.
        </DataFlowRow>
        <DataFlowRow term="Microsoft Azure Speech">
          Transcribes you when you answer out loud, and speaks the
          interviewer&apos;s replies. This app keeps the transcript, never the
          audio.
        </DataFlowRow>
        <DataFlowRow term="This app">
          Keeps transcripts, scores and documents until you delete them.
          Deleting an interview removes its transcript and scores; deleting a
          document removes the document.
        </DataFlowRow>
      </dl>
    </Card>
  );
}
