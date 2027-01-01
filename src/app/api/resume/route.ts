import { reportError } from "@/lib/alerts";
import { apiError, apiJson } from "@/lib/api/errors";
import { requireUser } from "@/lib/auth/server";
import { checkLimit } from "@/lib/rate-limit";
import {
  createResumeLink,
  findOrCreateApplication,
  findResume,
  isOwnPath,
  newResumePath,
  removeResumeFiles,
  RESUME_BUCKET,
} from "@/lib/resume/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { findResumeProblem } from "@/lib/validation/resume";

/**
 * The hacker's own resume (BE-7, docs/api-contract.md). Uploading takes two calls, because hosts
 * limit request bodies (Vercel: 4.5 MB) below our 5 MB limit, so the file goes straight to storage:
 *
 * 1. POST: the server checks the draft and gives a one-time upload token for a new file name.
 * 2. The browser uploads the file to the private bucket with that token.
 * 3. PUT: the server checks the stored file really is a PDF under 5 MB, then makes it the resume.
 */

const locked = () => apiError(409, "locked", "The application was already submitted.");
const failed = (message: string) => apiError(500, "server-error", message);

/** POST /api/resume: start an upload. */
export async function POST() {
  const { user, supabase, response } = await requireUser();
  if (response) return response;
  const limited = await checkLimit("upload", user.id);
  if (limited) return limited;
  try {
    const application = await findOrCreateApplication(supabase, user.id);
    if (application.status !== "draft") return locked();

    const { data, error } = await createAdminClient()
      .storage.from(RESUME_BUCKET)
      .createSignedUploadUrl(newResumePath(user.id));
    if (error) return failed("Could not start the upload.");
    return apiJson({ path: data.path, token: data.token });
  } catch (error) {
    await reportError("resume start", error);
    return failed("Could not start the upload.");
  }
}

/** PUT /api/resume: finish an upload. Body: { path, fileName }. */
export async function PUT(request: Request) {
  const { user, supabase, response } = await requireUser();
  if (response) return response;

  const body: unknown = await request.json().catch(() => null);
  const { path, fileName } = (typeof body === "object" && body !== null ? body : {}) as Record<
    string,
    unknown
  >;
  if (typeof path !== "string" || !isOwnPath(user.id, path) || typeof fileName !== "string") {
    return apiError(400, "invalid-request", "Send { path, fileName } from your own upload.");
  }
  const name = fileName.trim().slice(0, 255) || "resume.pdf";
  const admin = createAdminClient();

  try {
    const application = await findOrCreateApplication(supabase, user.id);
    if (application.status !== "draft") {
      await removeResumeFiles([path]);
      return locked();
    }

    const { data: file, error } = await admin.storage.from(RESUME_BUCKET).download(path);
    if (error || !file) return apiError(400, "invalid-request", "Upload the file first.");

    const problem = await findResumeProblem(file);
    if (problem) {
      await removeResumeFiles([path]);
      return problem === "too-large"
        ? apiError(413, "file-too-large", "The resume is over 5 MB.")
        : apiError(415, "not-a-pdf", "The resume isn't a PDF.");
    }

    const earlier = await findResume(application.id);
    const { error: saveError } = await admin.from("resumes").upsert({
      application_id: application.id,
      storage_path: path,
      file_name: name,
      size: file.size,
      uploaded_at: new Date().toISOString(),
    });
    if (saveError) return failed("Could not save the resume.");
    if (earlier && earlier.storage_path !== path) await removeResumeFiles([earlier.storage_path]);

    return apiJson({ fileName: name, size: file.size });
  } catch (error) {
    await reportError("resume save", error);
    return failed("Could not save the resume.");
  }
}

/** DELETE /api/resume: remove the resume. */
export async function DELETE() {
  const { user, supabase, response } = await requireUser();
  if (response) return response;
  try {
    const application = await findOrCreateApplication(supabase, user.id);
    if (application.status !== "draft") return locked();

    const resume = await findResume(application.id);
    if (resume) {
      const { error } = await createAdminClient()
        .from("resumes")
        .delete()
        .eq("application_id", application.id);
      if (error) return failed("Could not remove the resume.");
      await removeResumeFiles([resume.storage_path]);
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    await reportError("resume remove", error);
    return failed("Could not remove the resume.");
  }
}

/** GET /api/resume: a 10-minute link to the hacker's own resume. */
export async function GET() {
  const { user, supabase, response } = await requireUser();
  if (response) return response;
  try {
    const { data: application } = await supabase
      .from("applications")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle<{ id: string }>();
    const resume = application && (await findResume(application.id));
    if (!resume) return apiError(404, "not-found", "There is no resume.");
    return apiJson(await createResumeLink(resume.storage_path));
  } catch (error) {
    await reportError("resume open", error);
    return failed("Could not open the resume.");
  }
}
