import { useEffect } from "react";

/**
 * Runs when the page appears: on the first visit, on coming back from another page, and on coming
 * back from another tab, where the same account may have changed something.
 */
export function useOnShow(refresh: () => void) {
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    refresh();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [refresh]);
}
