import { countUnreleased, isDecision, isUnreleased } from "./decision";
import type { ApplicationList, ApplicationRow, ListQuery, Sort } from "./types";

/** How the list searches, filters, sorts and pages. The API and the mock both use it. */
const PAGE_SIZE = 20;

/** Ignores capitals and accents, so "garcia" finds "García". */
const simplify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("’", "'")
    .toLowerCase();

/** Whether every word of the search is part of the text. */
export function matchesWords(text: string, search: string) {
  const simple = simplify(text);
  return simplify(search)
    .split(/\s+/)
    .every((word) => simple.includes(word));
}

const matches = (row: ApplicationRow, search: string) =>
  matchesWords(`${row.name} ${row.email}`, search);

/** Applications without a score go last in both directions. */
function byScore(direction: 1 | -1) {
  return (a: ApplicationRow, b: ApplicationRow) => {
    if (a.score === null || b.score === null) {
      return Number(a.score === null) - Number(b.score === null);
    }
    return (a.score - b.score) * direction;
  };
}

const order: Record<Sort, (a: ApplicationRow, b: ApplicationRow) => number> = {
  newest: (a, b) => b.submittedAt.localeCompare(a.submittedAt),
  oldest: (a, b) => a.submittedAt.localeCompare(b.submittedAt),
  name: (a, b) => a.name.localeCompare(b.name),
  highest: byScore(-1),
  lowest: byScore(1),
};

/** Every row that matches, in order, on all pages together. */
export function findRows<Row extends ApplicationRow>(
  rows: Row[],
  { search, status, school, sort }: ListQuery,
  alwaysInclude?: string,
): Row[] {
  return (
    rows
      .filter(
        (row) =>
          row.id === alwaysInclude ||
          (matches(row, search) &&
            (!status || row.status === status) &&
            (!school || row.school === school)),
      )
      // The id settles ties, so no one shows up on two pages.
      .sort((a, b) => order[sort](a, b) || a.id.localeCompare(b.id))
  );
}

/** Every decision hackers can't see yet, as text that changes whenever one of them does. */
export const unreleasedVersion = (rows: ApplicationRow[]) =>
  rows
    .filter(isUnreleased)
    .map((row) => `${row.id} ${row.status}`)
    .sort()
    .join();

/** One page of the list, with the counts for everyone. `everyone` is every submitted application. */
export function buildList(
  everyone: ApplicationRow[],
  drafts: number,
  query: ListQuery,
): ApplicationList {
  const found = findRows(everyone, query);
  const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(query.page, lastPage);
  return {
    rows: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: found.length,
    page,
    pageSize: PAGE_SIZE,
    submitted: everyone.length,
    drafts,
    unreleased: countUnreleased(everyone),
    unreleasedVersion: unreleasedVersion(everyone),
    undecided: everyone.filter((row) => !isDecision(row.status)).length,
  };
}
