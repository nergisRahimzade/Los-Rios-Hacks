import type { ReactNode } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** The plain card that every admin page sits on. */
export function AdminPanel({ children }: { children: ReactNode }) {
  return (
    <section className="flex-1 px-3 pt-16 pb-20 sm:px-5">
      <div className="mx-auto max-w-6xl rounded-3xl border-4 border-gold bg-mist p-4 text-night sm:p-8">
        {children}
      </div>
    </section>
  );
}

/** Only for the made-up applications, shown when Supabase isn't set up. */
export function PreviewNotice({ children }: { children: ReactNode }) {
  if (isSupabaseConfigured) return null;
  return (
    <p className="my-4 rounded-xl bg-butter px-4 py-2 text-base">
      <strong>Preview:</strong> {children}
    </p>
  );
}
