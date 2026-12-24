import { sampleApplications, sampleDrafts } from "./sample-applications";
import type { AdminService, ApplicationRow, Sort } from "./types";

/** Stand-in for BE-9. It holds only made-up people, because it doesn't check who is asking. */
const PAGE_SIZE = 20;

const wait = () => new Promise((resolve) => setTimeout(resolve, 300));

/** Ignores capitals and accents, so "garcia" finds "García". */
const simplify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("’", "'")
    .toLowerCase();

function matches(row: ApplicationRow, search: string) {
  const text = simplify(`${row.name} ${row.email}`);
  return simplify(search)
    .split(/\s+/)
    .every((word) => text.includes(word));
}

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

export const mockAdmin: AdminService = {
  async list({ search, status, school, sort, page }) {
    await wait();
    const found = sampleApplications
      .filter(
        (row) =>
          matches(row, search) &&
          (!status || row.status === status) &&
          (!school || row.school === school),
      )
      // The id settles ties, so no one shows up on two pages.
      .sort((a, b) => order[sort](a, b) || a.id.localeCompare(b.id));

    const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const shownPage = Math.min(page, lastPage);
    return {
      rows: found.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE),
      total: found.length,
      page: shownPage,
      pageSize: PAGE_SIZE,
      submitted: sampleApplications.length,
      drafts: sampleDrafts,
    };
  },
};
