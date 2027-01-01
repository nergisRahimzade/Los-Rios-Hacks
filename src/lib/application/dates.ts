import { event } from "../../../content/event";

/**
 * The first and last day to apply (BE-15), like "2027-03-27", in Sacramento time.
 *
 * They come from content/event.ts. A deploy can set `NEXT_PUBLIC_APPLICATIONS_OPEN` and
 * `NEXT_PUBLIC_APPLICATIONS_CLOSE` instead, so the test site can try "not open yet" and "closed"
 * without a code change. Leave them unset on production, so the dates in git are the real ones.
 * Anything that isn't a real YYYY-MM-DD date is ignored.
 */
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function readDate(value: string | undefined | null): string | null {
  if (!value || !DATE.test(value)) return null;
  // Rejects dates like 2027-02-30 and 2027-13-01.
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : null;
}

// Written out in full: Next.js puts NEXT_PUBLIC_ values into the browser's code only this way.
const openOverride = readDate(process.env.NEXT_PUBLIC_APPLICATIONS_OPEN);
const closeOverride = readDate(process.env.NEXT_PUBLIC_APPLICATIONS_CLOSE);

export const applicationDates = {
  open: openOverride ?? readDate(event.applicationsOpen),
  close: closeOverride ?? readDate(event.applicationsClose),
};
