import { useCallback, useRef, useState } from "react";
import { admin } from "@/lib/admin";
import type { ApplicationDetail, Decision, DetailPage } from "@/lib/admin/types";
import { useOnShow } from "@/lib/use-on-show";
import { readQuery } from "./list-query";

/** Loads an application and its neighbors in the list that `address` describes, and saves reviews. */
export function useApplicationReview(id: string, address: string) {
  /** Undefined while loading, and null when there's no such application. */
  const [page, setPage] = useState<DetailPage | null>();
  const [failed, setFailed] = useState(false);
  /** Goes up with each save, which outdates a copy that is still loading. */
  const saves = useRef(0);

  const load = useCallback(async () => {
    const savesBefore = saves.current;
    try {
      const loaded = await admin.open(id, readQuery(new URLSearchParams(address)));
      if (saves.current !== savesBefore) return;
      setPage(loaded);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [id, address]);

  useOnShow(load);

  /**
   * Shows the saved application but keeps its neighbors. A score or decision can change its place in the list,
   * and "Next" should still lead to the one that was next.
   */
  async function save(action: () => Promise<ApplicationDetail | undefined>) {
    const application = await action();
    if (!application) return load();
    saves.current += 1;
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
