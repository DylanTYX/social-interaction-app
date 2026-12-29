import { ClientVisibleError } from "@/shared/server/errors";
import { readCappedBody } from "@/shared/server/read-body";

import { extractTextFromPdf } from "./pdf";

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_PDF_LABEL = "10 MB";

/** Allowance for multipart boundaries, headers and the other form fields. */
const MULTIPART_OVERHEAD_BYTES = 16 * 1024;

interface PdfUploadPayload {
  rawText: string;
  /** Requested text fields, trimmed; blank ones are null. */
  fields: Record<string, string | null>;
}

async function readUploadForm(request: Request): Promise<FormData> {
  const body = await readCappedBody(
    request,
    MAX_PDF_BYTES + MULTIPART_OVERHEAD_BYTES,
    `Upload is too large. Keep PDFs under ${MAX_PDF_LABEL}.`,
  );
  if (!body) return request.formData();

  return new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body,
  }).formData();
}

/** Parse a `multipart/form-data` PDF upload and extract its text. */
export async function parsePdfUpload(
  request: Request,
  options: {
    textFields: string[];
    minChars: number;
    /** Shown when extraction yields too little text (usually a scanned PDF). */
    tooLittleTextMessage: string;
  },
): Promise<PdfUploadPayload> {
  const form = await readUploadForm(request);
  const file = form.get("file");

  const fields: Record<string, string | null> = {};
  for (const name of options.textFields) {
    const raw = form.get(name);
    fields[name] = typeof raw === "string" && raw.trim() ? raw.trim() : null;
  }

  if (!(file instanceof Blob)) {
    throw new ClientVisibleError("Choose a PDF to upload.");
  }
  if (file.size === 0) {
    throw new ClientVisibleError("That file is empty. Choose another one.");
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new ClientVisibleError(
      `PDF is too large. Keep uploads under ${MAX_PDF_LABEL}.`,
      413,
    );
  }

  const fileName =
    file instanceof File && typeof file.name === "string" ? file.name : "";
  const isPdf =
    (file.type || "") === "application/pdf" || /\.pdf$/i.test(fileName);
  if (!isPdf) {
    throw new ClientVisibleError(
      "Only PDF files can be uploaded. You can also paste the text.",
    );
  }

  const buffer = await file.arrayBuffer();

  let rawText: string;
  try {
    rawText = await extractTextFromPdf(buffer);
  } catch {
    throw new ClientVisibleError(
      "Couldn't read that file as a PDF. Try re-exporting it, or paste the text instead.",
    );
  }

  if (rawText.trim().length < options.minChars) {
    throw new ClientVisibleError(options.tooLittleTextMessage);
  }

  return { rawText, fields };
}
