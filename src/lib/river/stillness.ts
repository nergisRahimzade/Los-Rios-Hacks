import { useSyncExternalStore } from "react";

const KEY = "river-still";
const listeners = new Set<() => void>();

/** For when the browser keeps no storage */
let chosen: boolean | null = null;

function isHeld() {
  if (chosen !== null) return chosen;
  try {
    return localStorage.getItem(KEY) === "yes";
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** Whether the visitor asked the rivers to hold still, on every page. */
export const useHeldStill = () => useSyncExternalStore(subscribe, isHeld, () => false);

export function holdStill(still: boolean) {
  chosen = still;
  try {
    localStorage.setItem(KEY, still ? "yes" : "no");
  } catch {
    // It still holds until the page is loaded again.
  }
  listeners.forEach((listener) => listener());
}

/** Visitors who ask their device for less motion */
export const lessMotion = () => matchMedia("(prefers-reduced-motion: reduce)");
