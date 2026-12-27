import { buttonClass } from "@/components/ui/button-style";
import { withQuery } from "@/lib/admin/list-query";
import type { ListQuery } from "@/lib/admin/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * Downloads the list as it's filtered now, every page at once (BE-12), or its totals (DA-11). Only
 * on the real API: the preview's made-up people live in this browser.
 */
export function ExportLinks({ query }: { query: ListQuery }) {
  if (!isSupabaseConfigured) return null;
  const path = withQuery("/api/admin/export", { ...query, page: 1 });
  const totals = `${path}${path.includes("?") ? "&" : "?"}totals=1`;
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      <a href={path} download className={buttonClass("secondary")}>
        Download list (CSV)
      </a>
      <a href={totals} download className={buttonClass("secondary")}>
        Download totals (CSV)
      </a>
    </div>
  );
}
