import { useSyncExternalStore } from "react";
import { today } from "./sacramento-time";

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

/** Today's date, which moves on at midnight. Null on the server, which can't know when the page is read. */
export const useToday = () => useSyncExternalStore(subscribe, today, () => null);
