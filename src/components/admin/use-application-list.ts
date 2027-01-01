import { useCallback, useState } from "react";
import { admin } from "@/lib/admin";
import type { ApplicationList, ListQuery } from "@/lib/admin/types";
import { useLatest } from "@/lib/use-latest";
import { useOnShow } from "@/lib/use-on-show";
import { readQuery, writeQuery } from "@/lib/admin/list-query";

/**
 * Loads the list for a query, and again when the page is shown, since other admins change it too.
 * The previous list stays until the new one arrives.
 */
export function useApplicationList(query: ListQuery) {
  const address = writeQuery(query);
  const [list, setList] = useState<ApplicationList & { address: string }>();
  /** The query that was last answered, and whether that worked. */
  const [answered, setAnswered] = useState<{ address: string; failed: boolean }>();
  const [reloading, setReloading] = useState(false);
  const begin = useLatest();

  const load = useCallback(async () => {
    const isLatest = begin();
    const result = await admin.list(readQuery(new URLSearchParams(address))).catch(() => null);
    if (!isLatest()) return;
    if (result) setList({ ...result, address });
    setAnswered({ address, failed: !result });
    setReloading(false);
  }, [begin, address]);

  useOnShow(load);

  const loading = reloading || answered?.address !== address;
  return {
    list,
    loading,
    /** Whether the list belongs to an earlier search, because this one is loading or failed. */
    outdated: list?.address !== address,
    failed: !loading && answered.failed,
    reload: () => {
      setReloading(true);
      void load();
    },
  };
}
