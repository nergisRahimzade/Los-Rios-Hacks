import { useToday } from "@/lib/use-today";
import { periodOn, type Period } from "./period";

/** Undefined until the page knows today's date. */
export function usePeriod(): Period | undefined {
  const date = useToday();
  return date ? periodOn(date) : undefined;
}
