const DAY = 24 * 60 * 60 * 1000;

const isoDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const longDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "numeric",
});

/** Today's date in Sacramento, like "2027-04-24". Dates in this form compare as text. */
export const today = () => isoDate.format(new Date());

/** Whole days between two dates like "2027-04-24". */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** Turns "2027-04-24" into "April 24". */
export const dateLabel = (date: string) => longDate.format(Date.parse(date));

const dateAndTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Los_Angeles",
});

const shortDateAndTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Los_Angeles",
});

/** Turns a full ISO date into "Apr 24, 9:00 AM", for lists. */
export const shortDateTimeLabel = (iso: string) => shortDateAndTime.format(new Date(iso));

/** Turns a full ISO date into "April 24, 2027 at 9:00 AM". */
export const dateTimeLabel = (iso: string) => dateAndTime.format(new Date(iso));
