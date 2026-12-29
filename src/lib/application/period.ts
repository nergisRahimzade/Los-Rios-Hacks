import { applicationDates } from "./dates";
import { today } from "@/lib/sacramento-time";

/** Whether applications can be filled in: not yet, now, or not anymore. */
export type Period = "early" | "open" | "closed";

/** The last day counts as open. A date that isn't set yet doesn't limit anything. */
export function periodOn(date: string): Period {
  const { open, close } = applicationDates;
  if (open && date < open) return "early";
  if (close && date > close) return "closed";
  return "open";
}

export const currentPeriod = () => periodOn(today());
