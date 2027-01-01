import assert from "node:assert/strict";
import { test } from "node:test";
import { applicationsCsv, exportColumns, toCsv, totals, type ExportRow } from "@/lib/admin/export";
import { sampleApplications } from "@/lib/admin/sample-applications";

const rows: ExportRow[] = sampleApplications.map((sample, index) => ({
  id: sample.id,
  name: sample.name,
  email: sample.email,
  school: sample.school,
  schoolName: sample.schoolName,
  status: sample.status,
  released: index % 2 ? null : (sample.status as ExportRow["released"]),
  submittedAt: sample.submittedAt,
  score: sample.reviews.length ? 3.5 : null,
  answers: sample.answers,
  hasResume: index % 2 === 0,
}));

/** A small CSV reader, enough to check what spreadsheets will see. */
function parse(csv: string) {
  assert.ok(csv.startsWith("\uFEFF"), "starts with a byte order mark for Excel");
  const lines: string[][] = [];
  let line: string[] = [], value = "", quoted = false;
  const text = csv.slice(1);
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (c === '"') quoted = false;
      else value += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { line.push(value); value = ""; }
    else if (c === "\r" && text[i + 1] === "\n") { line.push(value); lines.push(line); line = []; value = ""; i++; }
    else value += c;
  }
  return lines;
}

test("one row per application, with every column, in the list's order", () => {
  const lines = parse(applicationsCsv(rows));
  assert.equal(lines.length, rows.length + 1);
  assert.ok(lines.every((line) => line.length === exportColumns.length));
  assert.deepEqual(lines.slice(1).map((line) => line[0]), rows.map((row) => row.id));
  const header = lines[0];
  for (const name of ["Application ID", "Status", "Average score", "First name", "Email", "Shirt size", "Dietary restrictions", "Emergency contact’s name", "Resume"]) {
    assert.ok(header.includes(name), name);
  }
});

test("demographics are left out of the row export", () => {
  const header = parse(applicationsCsv(rows))[0];
  assert.ok(!header.includes("Gender"));
  assert.ok(!header.includes("Race or ethnicity"));
});

test("answers show as their labels, and long answers keep their line breaks", () => {
  const lines = parse(applicationsCsv(rows));
  const col = (name: string) => lines[0].indexOf(name);
  const withBreak = rows.findIndex((row) => String(row.answers.whyAttend).includes("\n"));
  assert.ok(withBreak >= 0);
  assert.equal(lines[withBreak + 1][col("Why do you want to attend?")], rows[withBreak].answers.whyAttend);
  assert.ok(lines.slice(1).every((line) => ["XS", "S", "M", "L", "XL", "2XL", "3XL"].includes(line[col("Shirt size")])));
  assert.ok(lines.slice(1).every((line) => ["Yes", "No"].includes(line[col("Resume")])));
});

test("cells that a spreadsheet would run as a formula are made harmless", () => {
  const lines = parse(toCsv([["=HYPERLINK(\"http://evil\")", "+1", "-2", "@x", "plain", 'say "hi", ok']]));
  assert.deepEqual(lines[0], ["'=HYPERLINK(\"http://evil\")", "'+1", "'-2", "'@x", "plain", 'say "hi", ok']);
});

test("totals count by status, school, shirt size and dietary need", () => {
  const lines = parse(totals(rows));
  const value = (group: string, name: string) => Number(lines.find((l) => l[0] === group && l[1] === name)?.[2]);
  assert.equal(value("All", "Applications"), rows.length);
  const groups = new Set(lines.slice(1).map((l) => l[0]));
  for (const group of ["Status", "School", "Shirt size", "Dietary need"]) assert.ok(groups.has(group), group);
  const sum = (group: string) => lines.filter((l) => l[0] === group).reduce((n, l) => n + Number(l[2]), 0);
  assert.equal(sum("Status"), rows.length);
  assert.equal(sum("School"), rows.length);
  assert.equal(sum("Shirt size"), rows.length);
  assert.ok(sum("Dietary need") >= rows.length, "several needs count once each");
  assert.equal(value("Shirt size", "3XL"), 0, "every size listed, even at 0");
  assert.equal(value("Status", "Accepted"), rows.filter((r) => r.status === "accepted").length);
});
