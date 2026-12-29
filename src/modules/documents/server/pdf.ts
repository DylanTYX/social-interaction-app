import { extractText, getDocumentProxy } from "unpdf";

import { ClientVisibleError } from "@/shared/server/errors";

const MAX_PDF_PAGES = 100;
const MAX_PDF_CHARS = 200_000;
const PDF_TIMEOUT_MS = 20_000;

class PdfTimeoutError extends Error {}

async function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new PdfTimeoutError("PDF processing timed out.")),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function extractTextFromPdf(
  buffer: ArrayBuffer | Uint8Array,
): Promise<string> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  try {
    return await withTimeout(extractBounded(bytes), PDF_TIMEOUT_MS);
  } catch (error) {
    if (error instanceof PdfTimeoutError) {
      throw new ClientVisibleError(
        "This PDF took too long to read. Try a smaller or simpler file.",
        413,
      );
    }
    throw error;
  }
}

async function extractBounded(bytes: Uint8Array): Promise<string> {
  let pdf;
  try {
    pdf = await getDocumentProxy(bytes);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to read PDF.";
    throw new Error(`Could not parse PDF file: ${message}`);
  }

  // `extractText` walks every page, so a huge document must be refused first.
  if (pdf.numPages > MAX_PDF_PAGES) {
    throw new ClientVisibleError(
      `This PDF has ${pdf.numPages} pages. Upload a document of ${MAX_PDF_PAGES} pages or fewer.`,
      413,
    );
  }

  const { text } = await extractText(pdf, { mergePages: true });
  const flat = Array.isArray(text) ? text.join("\n\n") : text;

  return flat
    .slice(0, MAX_PDF_CHARS)
    .replace(/\r\n/g, "\n")
    .replace(/ /g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
