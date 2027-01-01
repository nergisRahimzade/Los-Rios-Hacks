import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { RoleApplication, RoleId } from "@/lib/validation/role-application";
import type { SendResult, StoredRoleApplication } from "./types";

/** Saves and reads role applications with the secret key. The list is for admins only. */

export async function saveRoleApplication(application: RoleApplication): Promise<SendResult> {
  const { role, name, email, company, linkedin, message } = application;
  const { data, error } = await createAdminClient().rpc("add_role_application", {
    new_role: role,
    new_name: name,
    new_email: email,
    new_company: company,
    new_linkedin: linkedin,
    new_message: message,
  });
  if (error) throw new Error(`Could not save the application: ${error.message}`);
  return data === true ? "sent" : "too-many";
}

/** Call only after `requireAdmin`. */
export async function loadRoleApplications(role: RoleId): Promise<StoredRoleApplication[]> {
  const { data, error } = await createAdminClient().rpc("admin_role_applications", {
    target_role: role,
  });
  if (error) throw new Error(`Could not load the applications: ${error.message}`);
  return (data as StoredRoleApplication[]).map((item) => ({
    ...item,
    sentAt: new Date(item.sentAt).toISOString(),
  }));
}
