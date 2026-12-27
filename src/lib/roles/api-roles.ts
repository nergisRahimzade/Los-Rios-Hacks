import { ApiError, apiFetch } from "@/lib/api/client";
import type { RoleService, StoredRoleApplication } from "./types";

/** Role applications on the real API (docs/api-contract.md). */
export const apiRoles: RoleService = {
  async send(application) {
    try {
      await apiFetch("/api/role-applications", { method: "POST", body: JSON.stringify(application) });
      return "sent";
    } catch (error) {
      if (error instanceof ApiError && error.code === "rate-limited") return "too-many";
      throw error;
    }
  },

  list: (role) =>
    apiFetch<StoredRoleApplication[]>(`/api/admin/role-applications?role=${encodeURIComponent(role)}`),
};
