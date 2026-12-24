import { useSyncExternalStore } from "react";
import { mockAuth, readSessionEmail, subscribeToSession } from "./mock-auth";
import type { AuthService, Session } from "./types";

export type { AuthErrorCode, AuthResult, Session } from "./types";

/** The screens only import from this file, so swapping the mock for Supabase happens here. */
export const auth: AuthService = mockAuth;

/** The current session: undefined while loading, null when signed out. */
export function useSession(): Session | null | undefined {
  const email = useSyncExternalStore(subscribeToSession, readSessionEmail, () => undefined);
  return email ? { email } : (email as null | undefined);
}
