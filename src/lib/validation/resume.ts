const MAX_MEGABYTES = 5;

export const RESUME_HINT = `PDF, up to ${MAX_MEGABYTES} MB.`;

/** Why a file can't be used as a resume, or null. Reads the file, since anyone can rename one. */
export async function findResumeError(file: File): Promise<string | null> {
  if (file.size > MAX_MEGABYTES * 1024 * 1024) {
    return `This file is over ${MAX_MEGABYTES} MB. Choose a smaller PDF.`;
  }
  const start = await file.slice(0, 1024).text();
  return start.includes("%PDF-") ? null : "This file isn’t a PDF. Save it as a PDF and try again.";
}
