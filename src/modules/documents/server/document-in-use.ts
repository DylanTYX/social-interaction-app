import { ClientVisibleError } from "@/shared/server/errors";

/** Refuses a text edit to a document a live interview is still reading. */
export class DocumentInUseError extends ClientVisibleError {
  constructor(
    readonly inProgress: number,
    noun: "job description" | "resume",
  ) {
    super(
      inProgress === 1
        ? `1 interview is still in progress with this ${noun}.`
        : `${inProgress} interviews are still in progress with this ${noun}.`,
      409,
      undefined,
      { inProgress },
    );
    this.name = "DocumentInUseError";
  }
}
