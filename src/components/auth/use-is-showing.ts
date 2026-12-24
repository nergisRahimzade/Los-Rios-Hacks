import { useEffect, useRef } from "react";

/**
 * Tells slow requests whether their screen is still there. Signing in finishes a moment after the
 * button is pressed, and must not move someone who has closed the popup or left the page.
 */
export function useIsShowing(open = true) {
  const showing = useRef(false);
  useEffect(() => {
    showing.current = open;
    return () => {
      showing.current = false;
    };
  }, [open]);
  return showing;
}
