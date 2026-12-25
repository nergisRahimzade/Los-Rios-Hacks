/**
 * The two Supabase values that are safe in the browser. Next.js copies `NEXT_PUBLIC_` variables
 * into the browser code at build time, so they must be written out in full here, never looked up
 * by a name held in a variable.
 *
 * The secret key is not here on purpose: it lives only in `./admin.ts`, which is server-only.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/**
 * False on a machine without a `.env.local`. The site then keeps using the browser-only preview
 * services, so the frontend team can work without a Supabase project.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export function requireSupabaseEnv() {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and fill in the Supabase values.",
    );
  }
  return { url: supabaseUrl, key: supabasePublishableKey };
}
