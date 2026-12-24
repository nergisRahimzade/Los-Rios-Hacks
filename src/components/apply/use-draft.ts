import { useCallback, useEffect, useRef, useState } from "react";
import { drafts } from "@/lib/application";
import type { Answer, Answers } from "@/lib/validation/application";

const SAVE_DELAY = 500;

export type SaveState = "idle" | "saving" | "saved" | "failed";

/** Loads the account's answers, then saves each change shortly after it's made. */
export function useDraft(email: string) {
  /** Undefined while loading. */
  const [answers, setAnswers] = useState<Answers>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const loaded = useRef(false);
  const unsaved = useRef<Answers>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Saves run one after another, so an older one can't land last. */
  const lastSave = useRef(Promise.resolve());

  const load = useCallback(async () => {
    try {
      const saved = await drafts.load(email);
      if (loaded.current) return;
      loaded.current = true;
      // The account's email is the starting answer, and is saved with the first change.
      if (saved.email === undefined) unsaved.current = { email };
      setAnswers({ email, ...saved });
    } catch {
      setLoadFailed(true);
    }
  }, [email]);

  const saveNow = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const changes = unsaved.current;
    if (Object.keys(changes).length === 0) return;
    unsaved.current = {};
    lastSave.current = lastSave.current.then(async () => {
      try {
        await drafts.save(email, changes);
        if (!timer.current) setSaveState("saved");
      } catch {
        unsaved.current = { ...changes, ...unsaved.current };
        setSaveState("failed");
      }
    });
  }, [email]);

  useEffect(() => {
    if (!loaded.current) void load();
  }, [load]);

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
    setAnswers((current) => ({ ...current, [id]: answer }));
    unsaved.current = { ...unsaved.current, [id]: answer };
    setSaveState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(saveNow, SAVE_DELAY);
  }

  function retryLoad() {
    setLoadFailed(false);
    void load();
  }

  return { answers, setAnswer, saveState, saveNow, loadFailed, retryLoad };
}
