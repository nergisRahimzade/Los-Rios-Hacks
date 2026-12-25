const MAX_MEGABYTES = 5;

/** The largest resume, in bytes. The storage bucket has the same limit (BE-7). */
export const MAX_RESUME_BYTES = MAX_MEGABYTES * 1024 * 1024;

export const RESUME_HINT = `PDF, up to ${MAX_MEGABYTES} MB.`;

export type ResumeProblem = "too-large" | "not-a-pdf";

/** What's wrong with a resume file, or null. The form and the API both use it. */
export async function findResumeProblem(file: Blob): Promise<ResumeProblem | null> {
  if (file.size > MAX_RESUME_BYTES) return "too-large";
  // Reads the file, since anyone can rename one.
  const start = await file.slice(0, 1024).text();
  return start.includes("%PDF-") ? null : "not-a-pdf";
}

const messages: Record<ResumeProblem, string> = {
  "too-large": `This file is over ${MAX_MEGABYTES} MB. Choose a smaller PDF.`,
  "not-a-pdf": "This file isn’t a PDF. Save it as a PDF and try again.",
};

/** Why a file can't be used as a resume, in words for the form, or null. */
export async function findResumeError(file: Blob): Promise<string | null> {
  const problem = await findResumeProblem(file);
  return problem && messages[problem];
}
