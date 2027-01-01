import { ApiError, apiFetch } from "@/lib/api/client";
import { withQuery } from "./list-query";
import type { AdminService, ApplicationDetail, ApplicationList, DetailPage } from "./types";

const ROOT = "/api/admin/applications";

/** The admin service on the real API (docs/api-contract.md). The server checks the role each time. */
export const apiAdmin: AdminService = {
  list: (query) => apiFetch<ApplicationList>(withQuery(ROOT, query)),

  async open(id, query) {
    try {
      return await apiFetch<DetailPage>(withQuery(`${ROOT}/${encodeURIComponent(id)}`, query));
    } catch (error) {
      if (error instanceof ApiError && error.code === "not-found") return null;
      throw error;
    }
  },

  saveScores: (id, scores) =>
    apiFetch<ApplicationDetail>(`${ROOT}/${id}/scores`, {
      method: "PUT",
      body: JSON.stringify({ scores }),
    }),

  addNote: (id, text) =>
    apiFetch<ApplicationDetail>(`${ROOT}/${id}/notes`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),

  async decide(ids, decision) {
    const { changed } = await apiFetch<{ changed: ApplicationDetail[] }>("/api/admin/decisions", {
      method: "POST",
      body: JSON.stringify({ ids, decision }),
    });
    return changed;
  },

  async release(version) {
    try {
      await apiFetch("/api/admin/release", {
        method: "POST",
        body: JSON.stringify({ version }),
      });
      return "released";
    } catch (error) {
      if (error instanceof ApiError && error.code === "changed") return "changed";
      throw error;
    }
  },
};
