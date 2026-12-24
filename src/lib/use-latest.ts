import { useCallback, useRef } from "react";

/**
 * Answers can arrive in a different order than they were asked for. Call `begin` with each request:
 * it returns a check for whether that request is still the latest one, to run on its answer.
 */
export function useLatest() {
  const latest = useRef(0);

  return useCallback(function begin() {
    latest.current += 1;
    const request = latest.current;
    return () => latest.current === request;
  }, []);
}
