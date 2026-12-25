import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { StoredStatus } from "@/lib/application/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Resume files (BE-7). They sit in a private bucket that no session can read: the server reaches
 * them with the secret key, only after checking who is asking, and hands out links that expire.
 */
export const RESUME_BUCKET = "resumes";

/** How long a link to open a resume works. */
export const LINK_SECONDS = 10 * 60;

/** Every upload gets a new name, so a failed or late upload never replaces the resume in use. */
export const newResumePath = (userId: string) => `${userId}/${crypto.randomUUID()}.pdf`;

/** Whether a path is one of this hacker's own uploads. */
export const isOwnPath = (userId: string, path: string) =>
  new RegExp(`^${userId}/[0-9a-f-]{36}\\.pdf$`).test(path);

export type OwnApplication = { id: string; status: StoredStatus };

/** The hacker's own application, created as an empty draft if they upload before saving anything. */
export async function findOrCreateApplication(
  supabase: SupabaseClient,
  userId: string,
): Promise<OwnApplication> {
  const find = () =>
    supabase
      .from("applications")
      .select("id, status")
      .eq("user_id", userId)
      .maybeSingle<OwnApplication>();

  let { data, error } = await find();
  if (!error && !data) {
    const created = await supabase.rpc("save_draft", { changes: {} });
    if (created.error) throw new Error(`Could not create the draft: ${created.error.message}`);
    ({ data, error } = await find());
  }
  if (error || !data) throw new Error(`Could not load the application: ${error?.message}`);
  return data;
}

export type StoredResume = { storage_path: string; file_name: string; size: number };

/** The application's current resume, or null. Server only: hackers can't read this table. */
export async function findResume(applicationId: string): Promise<StoredResume | null> {
  const { data, error } = await createAdminClient()
    .from("resumes")
    .select("storage_path, file_name, size")
    .eq("application_id", applicationId)
    .maybeSingle<StoredResume>();
  if (error) throw new Error(`Could not load the resume: ${error.message}`);
  return data;
}

/**
 * A link that opens a resume for 10 minutes. Call it only after checking that the caller may see
 * this resume: its own hacker, or an admin (`requireAdmin`, used by the admin pages in BE-10).
 */
export async function createResumeLink(storagePath: string) {
  const { data, error } = await createAdminClient()
    .storage.from(RESUME_BUCKET)
    .createSignedUrl(storagePath, LINK_SECONDS);
  if (error) throw new Error(`Could not make a resume link: ${error.message}`);
  return {
    url: data.signedUrl,
    expiresAt: new Date(Date.now() + LINK_SECONDS * 1000).toISOString(),
  };
}

export async function removeResumeFiles(paths: string[]) {
  if (paths.length === 0) return;
  await createAdminClient().storage.from(RESUME_BUCKET).remove(paths);
}
