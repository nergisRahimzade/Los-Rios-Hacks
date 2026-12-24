import { readRecord, saveRecord } from "@/lib/preview-storage";
import { reviewAnswers } from "@/lib/validation/application";
import { averageScore } from "./score";
import { sampleApplications, sampleDrafts, type SampleApplication } from "./sample-applications";
import type { AdminService, ApplicationDetail, ApplicationRow, ListQuery, Note, Review, Sort } from "./types";

/**
 * Stand-in for BE-9 and BE-10. It holds only made-up people, because it doesn't check who is
 * asking. Your own scores and notes stay in this browser.
 */
const REVIEWS_KEY = "preview-reviews";
const YOU = "You";
const PAGE_SIZE = 20;

const wait = () => new Promise((resolve) => setTimeout(resolve, 300));

type Saved = { scores?: Review["scores"]; savedAt?: string; notes?: Note[] };

/** A sample application together with what you've added to it. */
function build(sample: SampleApplication, saved: Saved = {}): ApplicationDetail {
  const reviews = [...sample.reviews];
  if (saved.scores && saved.savedAt) {
    reviews.push({ reviewer: YOU, isYou: true, scores: saved.scores, savedAt: saved.savedAt });
  }
  return {
    ...sample,
    status: sample.status === "submitted" && reviews.length > 0 ? "in_review" : sample.status,
    score: averageScore(reviews),
    answers: reviewAnswers(sample.answers),
    resumeUrl: sample.answers.resume ? "/docs/sample-resume.pdf" : null,
    reviews,
    notes: [...sample.notes, ...(saved.notes ?? [])],
  };
}

function readAll() {
  const saved = readRecord<Saved>(REVIEWS_KEY);
  return sampleApplications.map((sample) => build(sample, saved[sample.id]));
}

function change(id: string, update: (saved: Saved) => Saved): ApplicationDetail {
  const sample = sampleApplications.find((item) => item.id === id);
  if (!sample) throw new Error("No such application");
  const all = readRecord<Saved>(REVIEWS_KEY);
  const saved = update(all[id] ?? {});
  saveRecord(REVIEWS_KEY, { ...all, [id]: saved });
  return build(sample, saved);
}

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

function find({ search, status, school, sort }: ListQuery, alwaysInclude?: string) {
  return (
    readAll()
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

export const mockAdmin: AdminService = {
  async list(query) {
    await wait();
    const found = find(query);
    const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const page = Math.min(query.page, lastPage);
    return {
      rows: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
      total: found.length,
      page,
      pageSize: PAGE_SIZE,
      submitted: sampleApplications.length,
      drafts: sampleDrafts,
    };
  },

  async open(id, query) {
    await wait();
    // Scoring can move an application out of the filtered list, but it still needs neighbors.
    const found = find(query, id);
    const index = found.findIndex((item) => item.id === id);
    if (index === -1) return null;
    return {
      application: found[index],
      previousId: found[index - 1]?.id ?? null,
      nextId: found[index + 1]?.id ?? null,
      position: index + 1,
      total: found.length,
    };
  },

  async saveScores(id, scores) {
    await wait();
    return change(id, (saved) => ({ ...saved, scores, savedAt: new Date().toISOString() }));
  },

  async addNote(id, text) {
    await wait();
    const note = { author: YOU, text, writtenAt: new Date().toISOString() };
    return change(id, (saved) => ({ ...saved, notes: [...(saved.notes ?? []), note] }));
  },
};
