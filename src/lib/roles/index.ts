import { isSupabaseConfigured } from "@/lib/supabase/env";
import { apiRoles } from "./api-roles";
import { mockRoles } from "./mock-roles";
import type { RoleService } from "./types";

/** The forms and the admin page only use this. Without Supabase, the browser-only mock. */
export const roleApplications: RoleService = isSupabaseConfigured ? apiRoles : mockRoles;
