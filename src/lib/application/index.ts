import { isSupabaseConfigured } from "@/lib/supabase/env";
import { apiApplications } from "./api-applications";
import { mockApplications } from "./mock-drafts";
import type { ApplicationService } from "./types";

/**
 * The form only uses this service. With Supabase set up it talks to the API; without it, the
 * browser-only mock, so the frontend still runs on any machine.
 */
export const applications: ApplicationService = isSupabaseConfigured
  ? apiApplications
  : mockApplications;
