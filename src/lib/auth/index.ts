import { useSyncExternalStore } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { mockAuth, readSessionEmail, subscribeToSession } from "./mock-auth";
import { readSupabaseSessionEmail, subscribeToSupabaseSession, supabaseAuth } from "./supabase-auth";
import type { AuthService, Session } from "./types";

export type { AuthErrorCode, AuthResult, CodePurpose, Session } from "./types";

/**
 * The screens only import from this file. With Supabase set up (.env.local) they use the real
 * sign-in; without it, the browser-only mock, so the frontend still runs on any machine.
 */
export const auth: AuthService = isSupabaseConfigured ? supabaseAuth : mockAuth;

const subscribe = isSupabaseConfigured ? subscribeToSupabaseSession : subscribeToSession;
const read = isSupabaseConfigured ? readSupabaseSessionEmail : readSessionEmail;

/** The current session: undefined while loading, null when signed out. */
export function useSession(): Session | null | undefined {
  const email = useSyncExternalStore(subscribe, read, () => undefined);
  return email ? { email } : (email as null | undefined);
}
