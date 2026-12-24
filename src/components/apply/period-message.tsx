import { event } from "../../../content/event";
import type { Period } from "@/lib/application/period";
import { dateLabel } from "@/lib/sacramento-time";

/** Titles for when applications can't be filled in. */
export const periodTitles: Record<Exclude<Period, "open">, string> = {
  early: "Applications aren’t open yet",
  closed: "Applications are closed",
};

export function PeriodMessage({ period }: { period: Exclude<Period, "open"> }) {
  const { applicationsOpen, applicationsClose } = event;

  if (period === "early") {
    return (
      <p>
        {applicationsOpen
          ? `They open on ${dateLabel(applicationsOpen)}. Come back then to apply.`
          : "We’ll post the opening date soon."}
      </p>
    );
  }
  return (
    <p>
      {applicationsClose
        ? `The last day to apply was ${dateLabel(applicationsClose)}.`
        : "We’re no longer taking applications."}
    </p>
  );
}
