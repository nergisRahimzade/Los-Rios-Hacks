import { readRecord, saveRecord } from "@/lib/preview-storage";
import { reviewAnswers } from "@/lib/validation/application";
import { countUnreleased, isDecision, isUnreleased } from "./decision";
import { averageScore } from "./score";
import { sampleApplications, sampleDrafts, type SampleApplication } from "./sample-applications";
import {
  adminStatuses,
  type AdminService,
  type AdminStatus,
  type ApplicationDetail,
  type ApplicationRow,
  type Decision,
  type ListQuery,
  type Note,
  type Review,
  type Sort,
} from "./types";

/**
 * Stand-in for BE-9, BE-10 and BE-11. It holds only made-up people, because it doesn't check who is
 * asking. What you save stays in this browser, and releasing decisions emails no one.
 */
const REVIEWS_KEY = "preview-reviews";
const YOU = "You";
const PAGE_SIZE = 20;

const wait = () => new Promise((resolve) => setTimeout(resolve, 300));

type Saved = {
  scores?: Review["scores"];
  savedAt?: string;
  notes?: Note[];
  /** Replaces the sample's own decision. A null value took it back. */
  decision?: { value: Decision | null; at: string };
  released?: Decision;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** Skips anything damaged or saved by an older version of the site, which would break the pages. */
function readSaved(): Record<string, Saved> {
  const usable = ({ scores, savedAt, notes, decision, released }: Record<string, unknown>) => ({
    ...(isRecord(scores) && typeof savedAt === "string" && { scores, savedAt }),
    ...(Array.isArray(notes) && { notes: notes.filter(isRecord) }),
    ...(isRecord(decision) && typeof decision.at === "string" && { decision }),
    ...(adminStatuses.some((status) => status === released) && { released }),
  });
  const entries = Object.entries(readRecord<unknown>(REVIEWS_KEY));
  return Object.fromEntries(
    entries.flatMap(([id, saved]) => (isRecord(saved) ? [[id, usable(saved) as Saved]] : [])),
  );
}

/** A sample application together with what you've added to it. */
function build(sample: SampleApplication, saved: Saved = {}): ApplicationDetail {
  const reviews = [...sample.reviews];
  if (saved.scores && saved.savedAt) {
    reviews.push({ reviewer: YOU, isYou: true, scores: saved.scores, savedAt: saved.savedAt });
  }
  const { decision } = saved;
  let status: AdminStatus = reviews.length > 0 ? "in_review" : "submitted";
  if (decision?.value) status = decision.value;
  else if (!decision && isDecision(sample.status)) status = sample.status;
  return {
    ...sample,
    status,
    released: saved.released ?? null,
    decided: !decision ? sample.decided : decision.value ? { by: YOU, at: decision.at } : null,
    score: averageScore(reviews),
    answers: reviewAnswers(sample.answers),
    resumeUrl: sample.answers.resume ? "/docs/sample-resume.pdf" : null,
    reviews,
    notes: [...sample.notes, ...(saved.notes ?? [])],
  };
}

function readAll() {
  const saved = readSaved();
  return sampleApplications.map((sample) => build(sample, saved[sample.id]));
}

/** Changes all of these in one write, so it can't stop halfway. */
function changeAll(ids: string[], update: (saved: Saved) => Saved): ApplicationDetail[] {
  const all = readSaved();
  const changed = ids.map((id) => {
    const sample = sampleApplications.find((item) => item.id === id);
    if (!sample) throw new Error("No such application");
    all[id] = update(all[id] ?? {});
    return build(sample, all[id]);
  });
  saveRecord(REVIEWS_KEY, all);
  return changed;
}

const change = (id: string, update: (saved: Saved) => Saved) => changeAll([id], update)[0];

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

const versionOf = (rows: ApplicationRow[]) =>
  rows
    .filter(isUnreleased)
    .map((row) => `${row.id} ${row.status}`)
    .join();

export const mockAdmin: AdminService = {
  async list(query) {
    await wait();
    const found = find(query);
    const everyone = readAll();
    const lastPage = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const page = Math.min(query.page, lastPage);
    return {
      rows: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
      total: found.length,
      page,
      pageSize: PAGE_SIZE,
      submitted: sampleApplications.length,
      drafts: sampleDrafts,
      unreleased: countUnreleased(everyone),
      unreleasedVersion: versionOf(everyone),
      undecided: everyone.filter((row) => !isDecision(row.status)).length,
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

  async decide(ids, decision) {
    await wait();
    const changing = readAll().filter(
      (row) =>
        ids.includes(row.id) &&
        row.status !== decision &&
        (decision || (isDecision(row.status) && !row.released)),
    );
    const at = new Date().toISOString();
    return changeAll(
      changing.map((row) => row.id),
      (saved) => ({ ...saved, decision: { value: decision, at } }),
    );
  },

  async release(version) {
    await wait();
    const rows = readAll();
    if (versionOf(rows) !== version) return "changed";
    const all = readSaved();
    for (const { id, status } of rows) {
      if (isDecision(status)) all[id] = { ...all[id], released: status };
    }
    saveRecord(REVIEWS_KEY, all);
    return "released";
  },
};
