import { useEffect, useState } from "react";
import { admin } from "@/lib/admin";
import type { ApplicationList, ListQuery } from "@/lib/admin/types";
import { readQuery, writeQuery } from "./list-query";

/** Loads the list for a query. The previous list stays until the new one arrives. */
export function useApplicationList(query: ListQuery) {
  const [list, setList] = useState<ApplicationList>();
  const [answered, setAnswered] = useState<{ request: string; failed: boolean }>();
  const [attempt, setAttempt] = useState(0);
  const address = writeQuery(query);
  const request = `${attempt} ${address}`;

  useEffect(() => {
    let current = true;
    admin.list(readQuery(new URLSearchParams(address))).then(
      (result) => {
        if (!current) return;
        setList(result);
        setAnswered({ request, failed: false });
      },
      () => {
        if (current) setAnswered({ request, failed: true });
      },
    );
    // A slow answer to an earlier query must not replace a newer one.
    return () => {
      current = false;
    };
  }, [address, request]);

  const loading = answered?.request !== request;
  return {
    list,
    loading,
    failed: !loading && answered.failed,
    reload: () => setAttempt((current) => current + 1),
  };
}
