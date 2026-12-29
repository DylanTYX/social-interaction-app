import type { JobDescriptionField } from "@/modules/documents/hooks/use-job-descriptions";
import { MIN_JOB_DESCRIPTION_CHARS } from "@/shared/lib/input-limits";

import {
  type DocumentEditConfig,
  DocumentEditDialog,
  type DocumentEditDialogProps,
} from "./document-edit-dialog";

const CONFIG: DocumentEditConfig<JobDescriptionField> = {
  idPrefix: "edit-jd",
  heading: "Edit job description",
  description:
    "Editing the text re-indexes it for retrieval, which is refused while an interview using it is still in progress.",
  titlePlaceholder: "e.g. Data Analyst at Monzo",
  notesPlaceholder:
    "Anything worth remembering — referrer, salary band, what to emphasise.",
  fields: [
    {
      name: "company",
      id: "edit-jd-company",
      label: "Company",
      placeholder: "e.g. Monzo",
      half: true,
    },
    {
      name: "roleTitle",
      id: "edit-jd-role",
      label: "Role title",
      placeholder: "e.g. Senior Product Manager",
      half: true,
    },
    {
      name: "sourceUrl",
      id: "edit-jd-url",
      label: "Link to the posting",
      placeholder: "https://…",
      inputProps: { type: "url", inputMode: "url" },
    },
  ],
  textLabel: "Job description text",
  textChangedNote: "will be re-indexed",
  minChars: MIN_JOB_DESCRIPTION_CHARS,
  tooShortMessage: `The job description needs at least ${MIN_JOB_DESCRIPTION_CHARS} characters.`,
};

/** Edit a saved job description. */
export function JobDescriptionEditDialog(
  props: DocumentEditDialogProps<JobDescriptionField>,
) {
  return <DocumentEditDialog config={CONFIG} {...props} />;
}
