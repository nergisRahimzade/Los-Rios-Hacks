import assert from "node:assert/strict";
import { test } from "node:test";
import { event } from "../../content/event";
import { applicationDates, readDate } from "@/lib/application/dates";
import { periodOn } from "@/lib/application/period";

test("only real YYYY-MM-DD dates are read", () => {
  assert.equal(readDate("2027-03-27"), "2027-03-27");
  assert.equal(readDate("2028-02-29"), "2028-02-29", "leap day");
  for (const bad of [undefined, null, "", "2027-3-27", "03/27/2027", "2027-02-30", "2027-13-01", "soon"]) {
    assert.equal(readDate(bad), null, String(bad));
  }
});

test("without overrides, the dates come from content/event.ts", () => {
  assert.equal(process.env.NEXT_PUBLIC_APPLICATIONS_OPEN, undefined);
  assert.deepEqual(applicationDates, { open: event.applicationsOpen, close: event.applicationsClose });
});

test("the dates in content/event.ts are valid, in order, and before the event", () => {
  const { applicationsOpen: open, applicationsClose: close } = event;
  for (const date of [open, close]) if (date !== null) assert.equal(readDate(date), date, `${date} isn't a real date`);
  if (open && close) assert.ok(open <= close, "applications open before they close");
  if (close) assert.ok(close < event.startDate, "applications close before the event starts");
});

test("the period follows the dates, and the last day still counts as open", () => {
  const saved = { ...applicationDates };
  try {
    Object.assign(applicationDates, { open: "2027-03-01", close: "2027-03-27" });
    assert.equal(periodOn("2027-02-28"), "early");
    assert.equal(periodOn("2027-03-01"), "open");
    assert.equal(periodOn("2027-03-27"), "open");
    assert.equal(periodOn("2027-03-28"), "closed");
    Object.assign(applicationDates, { open: null, close: null });
    assert.equal(periodOn("2030-01-01"), "open", "no dates set: open");
  } finally {
    Object.assign(applicationDates, saved);
  }
});
