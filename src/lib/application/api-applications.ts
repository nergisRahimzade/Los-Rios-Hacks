import { ApiError, apiFetch } from "@/lib/api/client";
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

  async uploadResume() {
    throw new Error("Resume upload arrives with BE-7.");
  },

  async removeResume() {
    throw new Error("Resume upload arrives with BE-7.");
  },

  async submit() {
    try {
      return await apiFetch<SubmitResult>("/api/application/submit", { method: "POST" });
    } catch (error) {
      // The two answers the form explains. Anything else shows as a failed submit.
      if (error instanceof ApiError && (error.code === "closed" || error.code === "incomplete")) {
        return { status: "error", code: error.code };
      }
      throw error;
    }
  },
};
