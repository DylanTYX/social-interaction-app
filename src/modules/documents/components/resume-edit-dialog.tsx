import type { ResumeField } from "@/modules/documents/hooks/use-resumes";
import { MIN_RESUME_CHARS } from "@/shared/lib/input-limits";

import {
  type DocumentEditConfig,
  DocumentEditDialog,
  type DocumentEditDialogProps,
} from "./document-edit-dialog";

const CONFIG: DocumentEditConfig<ResumeField> = {
  idPrefix: "edit-resume",
  heading: "Edit resume",
  description:
    "Editing the text changes what the interviewer reads, which is refused while an interview using it is still in progress.",
  titlePlaceholder: "e.g. Jane Doe · 2026",
  notesPlaceholder:
    "Anything worth remembering — which roles you send this one to, what to emphasise.",
  fields: [
    {
      name: "variant",
      id: "edit-resume-variant",
      label: "Version",
      placeholder: "e.g. Backend version",
    },
  ],
  textLabel: "Resume text",
  textChangedNote: "changes what the interviewer reads",
  minChars: MIN_RESUME_CHARS,
  tooShortMessage: `The resume needs at least ${MIN_RESUME_CHARS} characters.`,
};

/** Edit a saved resume. */
export function ResumeEditDialog(props: DocumentEditDialogProps<ResumeField>) {
  return <DocumentEditDialog config={CONFIG} {...props} />;
}
