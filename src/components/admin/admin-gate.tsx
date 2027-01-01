import type { ReactNode } from "react";
import { Panel } from "@/components/auth/account-page";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser, getRole } from "@/lib/auth/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Shows the admin pages to admins only, checked on the server (BE-4). The admin API checks again on
 * every request, so this only decides what the page shows.
 *
 * Without Supabase set up, the pages show the preview's made-up applications to anyone, as before.
 */
export async function AdminGate({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured) return children;

  const supabase = await createClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    return (
      <Panel title="Admins only">
        <p>Sign in with an organizer account to review applications.</p>
        <ButtonLink href="/sign-in" className="mt-6">
          Sign in
        </ButtonLink>
      </Panel>
    );
  }
  if ((await getRole(supabase)) !== "admin") {
    return (
      <Panel title="Admins only">
        <p>This page is for organizers. You’re signed in as {user.email}.</p>
        <ButtonLink href="/hacker-portal" className="mt-6">
          Go to your hacker portal
        </ButtonLink>
      </Panel>
    );
  }
  return children;
}
