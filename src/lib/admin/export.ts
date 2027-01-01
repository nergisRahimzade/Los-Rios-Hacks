import { steps, type Question } from "@/lib/validation/application-questions";
import { describeAnswer, listOf, textOf, type Answers } from "@/lib/validation/application";
import { isDecision } from "./decision";
import type { AdminStatus, ApplicationRow } from "./types";

/**
 * DA-11 and BE-12: the columns and totals of the CSV export (docs/export-columns.md). Plain
 * functions, so the API route and the tests use the same ones.
 */

/** An application as the export needs it: its list row plus every answer. */
export type ExportRow = ApplicationRow & { answers: Answers; hasResume: boolean };

const statusLabels: Record<AdminStatus, string> = {
  submitted: "Submitted",
  in_review: "In review",
  accepted: "Accepted",
  waitlisted: "Waitlisted",
  rejected: "Rejected",
};

/**
 * Demographics stay out of the row export: organizers don't need them per person, and leaving
 * them out means the file can't tie them to a name if it's shared (DA-9, DA-10).
 */
const LEFT_OUT = new Set(["gender", "ethnicity"]);

const questions: Question[] = steps
  .flatMap((step) => step.groups.flatMap((group) => group.questions))
  .filter((question) => !LEFT_OUT.has(question.id));

type Column = { header: string; value: (row: ExportRow) => string };

const sacramento = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Like 2027-03-02 14:05, in Sacramento time, which spreadsheets read as a date. */
const timeOf = (iso: string) => sacramento.format(new Date(iso)).replace(",", "");

export const exportColumns: Column[] = [
  { header: "Application ID", value: (row) => row.id },
  { header: "Status", value: (row) => statusLabels[row.status] },
  {
    header: "Applicant can see the decision",
    value: (row) => (!isDecision(row.status) ? "" : row.released === row.status ? "Yes" : "No"),
  },
  { header: "Average score", value: (row) => (row.score === null ? "" : row.score.toFixed(1)) },
  { header: "Submitted (Sacramento time)", value: (row) => timeOf(row.submittedAt) },
  ...questions.map(
    (question): Column => ({
      header: question.label,
      value:
        question.kind === "resume"
          ? (row) => (row.hasResume ? "Yes" : "No")
          : (row) => describeAnswer(question, row.answers) ?? "",
    }),
  ),
];

/** Cells a spreadsheet would run as a formula start with one of these. */
const FORMULA = /^[=+\-@\t\r]/;

function cell(text: string) {
  const safe = FORMULA.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** CSV that Excel, Numbers and Google Sheets all open with the accents right. */
export function toCsv(lines: string[][]) {
  return "\uFEFF" + lines.map((line) => line.map(cell).join(",")).join("\r\n") + "\r\n";
}

export const applicationsCsv = (rows: ExportRow[]) =>
  toCsv([
    exportColumns.map((column) => column.header),
    ...rows.map((row) => exportColumns.map((column) => column.value(row))),
  ]);

const optionsOf = (id: string) => {
  const question = questions.find((q) => q.id === id);
  return question && "options" in question ? question.options : [];
};

const schoolName = (row: ExportRow) => row.schoolName.trim() || "Other";

/**
 * Counts for organizers: by status, school, shirt size and dietary need (DA-11). A hacker with
 * several dietary needs counts once in each. Every option is listed, even at 0, so files from
 * different days line up.
 */
export function totals(rows: ExportRow[]) {
  const lines: string[][] = [["Group", "Value", "Count"]];
  const add = (group: string, counts: Map<string, number>) => {
    for (const [value, count] of counts) lines.push([group, value, String(count)]);
  };
  const tally = (keys: string[], values: (row: ExportRow) => string[]) => {
    const counts = new Map(keys.map((key) => [key, 0]));
    for (const row of rows) for (const value of values(row)) counts.set(value, (counts.get(value) ?? 0) + 1);
    return counts;
  };

  lines.push(["All", "Applications", String(rows.length)]);
  add("Status", tally(Object.values(statusLabels), (row) => [statusLabels[row.status]]));
  add(
    "School",
    new Map(
      [...tally([], (row) => [schoolName(row)])].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)),
    ),
  );
  const sizes = optionsOf("shirtSize");
  add(
    "Shirt size",
    tally(
      sizes.map((option) => option.label),
      (row) => [sizes.find((option) => option.value === textOf(row.answers, "shirtSize"))?.label ?? "Not answered"],
    ),
  );
  const diets = optionsOf("dietary");
  add(
    "Dietary need",
    tally(
      diets.map((option) => option.label),
      (row) => listOf(row.answers, "dietary").map((value) => diets.find((o) => o.value === value)?.label ?? value),
    ),
  );
  return toCsv(lines);
}
