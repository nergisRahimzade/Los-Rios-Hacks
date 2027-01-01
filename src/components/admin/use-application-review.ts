import { useCallback, useState } from "react";
import { admin } from "@/lib/admin";
import type { ApplicationDetail, Decision, DetailPage } from "@/lib/admin/types";
import { useLatest } from "@/lib/use-latest";
import { useOnShow } from "@/lib/use-on-show";
import { readQuery } from "@/lib/admin/list-query";

/** Loads an application and its neighbors in the list that `address` describes, and saves reviews. */
export function useApplicationReview(id: string, address: string) {
  /** Undefined while loading, and null when there's no such application. */
  const [page, setPage] = useState<DetailPage | null>();
  const [failed, setFailed] = useState(false);
  const begin = useLatest();

  const load = useCallback(async () => {
    const isLatest = begin();
    const query = readQuery(new URLSearchParams(address));
    const loaded = await admin.open(id, query).catch(() => undefined);
    if (!isLatest()) return;
    if (loaded !== undefined) setPage(loaded);
    setFailed(loaded === undefined);
  }, [begin, id, address]);

  useOnShow(load);

  /**
   * Shows the saved application but keeps its neighbors. A score or decision can change its place in
   * the list, and "Next" should still lead to the one that was next.
   */
  async function save(action: () => Promise<ApplicationDetail | undefined>) {
    const isLatest = begin();
    const application = await action();
    // When saves overlap, only a fresh copy is sure to have all of them.
    if (!application || !isLatest()) return load();
    setPage((current) => current && { ...current, application });
  }

  return {
    page,
    failed,
    retry: () => {
      setFailed(false);
      void load();
    },
    saveScores: (scores: Record<string, number>) => save(() => admin.saveScores(id, scores)),
    /** Someone else may have decided the same in the meantime, and then nothing changes. */
    decide: (decision: Decision | null) =>
      save(async () => (await admin.decide([id], decision))[0]),
    addNote: (text: string) => save(() => admin.addNote(id, text)),
  };
}
