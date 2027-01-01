import { readRecord, saveRecord } from "@/lib/preview-storage";
import type { RoleService, StoredRoleApplication } from "./types";

/**
 * Stand-in for when Supabase isn't set up. Applications stay in this browser, and the admin page in
 * the same browser lists them, so the team can try both sides.
 */
const KEY = "preview-role-applications";

const wait = () => new Promise((resolve) => setTimeout(resolve, 300));

export const mockRoles: RoleService = {
  async send(application) {
    await wait();
    const id = crypto.randomUUID();
    const saved = { ...application, id, sentAt: new Date().toISOString() };
    saveRecord(KEY, { ...readRecord<StoredRoleApplication>(KEY), [id]: saved });
    return "sent";
  },

  async list(role) {
    await wait();
    return Object.values(readRecord<StoredRoleApplication>(KEY))
      .filter((item) => item?.role === role && typeof item.sentAt === "string")
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  },
};
