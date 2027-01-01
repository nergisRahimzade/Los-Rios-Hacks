import { ApiError, apiFetch } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/browser";
import type { ApplicationService, SaveResult, SavedApplication, SubmitResult } from "./types";

/**
 * The application service on the real API (docs/api-contract.md). The `email` arguments come from
 * the mock's shape and are ignored: the session decides whose application it is.
 */
export const apiApplications: ApplicationService = {
  load: () => apiFetch<SavedApplication>("/api/application"),

  async save(_email, changes) {
    const { result } = await apiFetch<{ result: SaveResult }>("/api/application", {
      method: "PATCH",
      body: JSON.stringify({ changes }),
      // The form saves when the page is closing. This lets that last save finish.
      keepalive: true,
    });
    return result;
  },

  async uploadResume(_email, file) {
    // The file goes straight to storage with a one-time token, since hosts limit request bodies
    // below 5 MB. The server then checks it (see src/app/api/resume/route.ts).
    const { path, token } = await apiFetch<{ path: string; token: string }>("/api/resume", {
      method: "POST",
    });
    const { error } = await createClient()
      .storage.from("resumes")
      .uploadToSignedUrl(path, token, file, { contentType: "application/pdf" });
    if (error) throw error;
    await apiFetch("/api/resume", {
      method: "PUT",
      body: JSON.stringify({ path, fileName: file.name }),
    });
  },

  async removeResume() {
    await apiFetch("/api/resume", { method: "DELETE" });
  },

  async submit() {
    try {
      return await apiFetch<SubmitResult>("/api/application/submit", { method: "POST" });
    } catch (error) {
      // The two answers the form explains. Anything else shows as a failed submit.
      if (error instanceof ApiError && (error.code === "closed" || error.code === "incomplete")) {
        return { status: "error", code: error.code };
      }
      if (error instanceof ApiError && error.code === "rate-limited") {
        return { status: "error", code: "too-many" };
      }
      throw error;
    }
  },
};
