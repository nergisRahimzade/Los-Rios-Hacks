import type { RoleApplication, RoleId } from "@/lib/validation/role-application";

/** An application as admins see it. */
export type StoredRoleApplication = RoleApplication & { id: string; sentAt: string };

/** "too-many": this email already applied for this role 3 times today, or this network sent 10 in an hour (BE-13), so nothing was saved. */
export type SendResult = "sent" | "too-many";

/** What the forms and the admin page need. The API and the browser-only mock share this shape. */
export type RoleService = {
  send: (application: RoleApplication) => Promise<SendResult>;
  /** Admins only. Newest first. */
  list: (role: RoleId) => Promise<StoredRoleApplication[]>;
};
