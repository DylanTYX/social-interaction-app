import { AlertCircle, FileText } from "lucide-react";

import { Badge } from "@/shared/components/ui/badge";

/** Which job description the interview draws on, in the interview header. */
export function JobDescriptionChip({
  title,
  missing,
}: {
  title: string | null;
  missing: boolean;
}) {
  if (missing) {
    return (
      <Badge
        variant="warning"
        className="hidden h-6 sm:inline-flex"
        title="The job description this interview was set up with has been deleted. The interviewer is no longer drawing on it, and answers from here on are scored without it."
      >
        <AlertCircle />
        <span className="max-w-40 truncate">Job description unavailable</span>
      </Badge>
    );
  }

  if (!title) return null;

  return (
    <Badge
      variant="outline"
      className="hidden h-6 sm:inline-flex"
      title={title}
    >
      <FileText />
      <span className="max-w-40 truncate">{title}</span>
    </Badge>
  );
}
