import { isSupabaseConfigured } from "@/lib/supabase/env";
import { apiAdmin } from "./api-admin";
import { mockAdmin } from "./mock-admin";
import type { AdminService } from "./types";

/**
 * The admin pages only use this service. With Supabase set up it talks to the API; without it, the
 * browser-only mock with made-up people, so the frontend still runs on any machine.
 */
export const admin: AdminService = isSupabaseConfigured ? apiAdmin : mockAdmin;

/** Only the mock can release decisions until BE-11 adds the endpoint. */
export const canRelease = !isSupabaseConfigured;
