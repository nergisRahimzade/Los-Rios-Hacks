import { useCallback, useEffect, useRef, useState } from "react";
import { applications } from "@/lib/application";
import type { SavedApplication, SubmitResult } from "@/lib/application/types";
import type { Answer, Answers } from "@/lib/validation/application";
import { useLatest } from "@/lib/use-latest";
import { useOnShow } from "@/lib/use-on-show";

const SAVE_DELAY = 500;

export type SaveState = "idle" | "saving" | "saved" | "failed";
export type SubmitError = "incomplete" | "closed" | "too-many" | "failed";

/** Loads the account's application, saves each change shortly after it's made, and submits it. */
export function useDraft(email: string) {
  /** Undefined while loading. */
  const [application, setApplication] = useState<SavedApplication>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const loaded = useRef(false);
  /** Goes up with each change made here, which outdates a copy that is still loading. */
  const edits = useRef(0);
  const unsaved = useRef<Answers>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Saves run one after another, so an older one can't land last. */
  const lastSave = useRef(Promise.resolve());

  const begin = useLatest();

  const load = useCallback(async () => {
    const isLatest = begin();
    try {
      const editsBefore = edits.current;
      await lastSave.current;
      const saved = await applications.load(email);
      // Someone who kept working while this loaded has newer answers on screen.
      if (edits.current !== editsBefore || !isLatest()) return;
      if (saved.submittedAt) {
        // Show exactly what was sent.
        unsaved.current = {};
      } else if (saved.answers.email === undefined) {
        // The account's email is the starting answer, and is saved with the first change.
        unsaved.current = { email, ...unsaved.current };
      }
      loaded.current = true;
      setApplication({ ...saved, answers: { ...saved.answers, ...unsaved.current } });
    } catch {
      // What's already on screen still works without a refresh.
      if (!loaded.current && isLatest()) setLoadFailed(true);
    }
  }, [begin, email]);

  const saveNow = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const changes = unsaved.current;
    if (Object.keys(changes).length === 0) return;
    unsaved.current = {};
    lastSave.current = lastSave.current.then(async () => {
      try {
        const result = await applications.save(email, changes);
        // Submitted from another tab, so show what was sent instead of these edits.
        if (result === "locked") setApplication(await applications.load(email));
        if (!timer.current) setSaveState("saved");
      } catch {
        unsaved.current = { ...changes, ...unsaved.current };
        setSaveState("failed");
      }
    });
  }, [email]);

  // Another tab may have changed the answers, and what's submitted has to match what's on screen.
  useOnShow(load);

  // Leaving within the delay must not lose the last few letters.
  useEffect(() => {
    const saveWaiting = () => {
      if (timer.current) saveNow();
    };
    window.addEventListener("pagehide", saveWaiting);
    document.addEventListener("visibilitychange", saveWaiting);
    return () => {
      saveWaiting();
      window.removeEventListener("pagehide", saveWaiting);
      document.removeEventListener("visibilitychange", saveWaiting);
    };
  }, [saveNow]);

  function setAnswer(id: string, answer: Answer) {
    edits.current += 1;
    setApplication(
      (current) => current && { ...current, answers: { ...current.answers, [id]: answer } },
    );
    unsaved.current = { ...unsaved.current, [id]: answer };
    setSaveState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(saveNow, SAVE_DELAY);
  }

  /** Returns what went wrong, or nothing once the application is locked. */
  async function submit(): Promise<SubmitError | void> {
    saveNow();
    await lastSave.current;
    // What's submitted is the saved copy, so it has to match what's on screen.
    if (Object.keys(unsaved.current).length > 0) return "failed";
    let result: SubmitResult;
    try {
      result = await applications.submit(email);
    } catch {
      return "failed";
    }
    if (result.status === "error") return result.code;
    edits.current += 1;
    const { submittedAt } = result;
    setApplication((current) => current && { ...current, submittedAt, status: "received" });
  }

  function retryLoad() {
    setLoadFailed(false);
    void load();
  }

  return { application, setAnswer, saveState, saveNow, submit, loadFailed, retryLoad };
}
