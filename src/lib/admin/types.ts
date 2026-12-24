import type { Answers } from "@/lib/validation/application";

export const decisions = ["accepted", "waitlisted", "rejected"] as const;

export type Decision = (typeof decisions)[number];

/** What admins see. Drafts are only counted, so they never appear in the list. */
export const adminStatuses = [
  "submitted",
  "in_review",
  ...decisions,
] as const;

export type AdminStatus = (typeof adminStatuses)[number];

export const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name, A to Z" },
  { value: "highest", label: "Highest score first" },
  { value: "lowest", label: "Lowest score first" },
] as const;

export type Sort = (typeof sortOptions)[number]["value"];

export type ApplicationRow = {
  id: string;
  name: string;
  email: string;
  /** The answer to the school question, which is "other" for a school that isn't listed. */
  school: string;
  schoolName: string;
  status: AdminStatus;
  /** The decision the hacker can see. Null until one is released. */
  released: Decision | null;
  submittedAt: string;
  /** Average of the reviewers' scores, from 1 to 5. Null until someone scores it. */
  score: number | null;
};

export type ListQuery = {
  /** Part of a name or email. */
  search: string;
  status?: AdminStatus;
  school?: string;
  sort: Sort;
  page: number;
};

export type ApplicationList = {
  rows: ApplicationRow[];
  /** How many match the search and filters, on every page together. */
  total: number;
  /** The page these rows are from, which is the last one if the query asked for a later page. */
  page: number;
  pageSize: number;
  /** Everything submitted, and everything still a draft, whatever the filters. */
  submitted: number;
  drafts: number;
  /** Decisions that hackers can't see yet, whatever the filters. */
  unreleased: DecisionCounts;
  /** Changes whenever one of those decisions does, even if the counts stay the same. */
  unreleasedVersion: string;
  /** Submitted applications without a decision, whatever the filters. */
  undecided: number;
};

export type DecisionCounts = Record<Decision, number>;

/** "changed" means a decision changed since the list was loaded, so nothing was released. */
export type ReleaseResult = "released" | "changed";

/** One reviewer's scores, by criterion id. Scoring again replaces them. */
export type Review = {
  reviewer: string;
  isYou: boolean;
  scores: Record<string, number>;
  savedAt: string;
};

export type Note = { author: string; text: string; writtenAt: string };

export type ApplicationDetail = ApplicationRow & {
  /** Without the sensitive answers. See `reviewAnswers`. */
  answers: Answers;
  /** Opens the resume for a short time. Null when there isn't one. */
  resumeUrl: string | null;
  reviews: Review[];
  /** Who made the current decision. Null without one. */
  decided: { by: string; at: string } | null;
  /** Oldest first. */
  notes: Note[];
};

/** An application, with its place in the list the admin came from. */
export type DetailPage = {
  application: ApplicationDetail;
  previousId: string | null;
  nextId: string | null;
  position: number;
  total: number;
};

/** What the admin pages need. BE-9 and BE-10 replace the mock with the API behind this same shape. */
export type AdminService = {
  list: (query: ListQuery) => Promise<ApplicationList>;
  /** Null when there's no such application. */
  open: (id: string, query: ListQuery) => Promise<DetailPage | null>;
  /** Saves the signed-in admin's scores. The first score moves it from Submitted to In review. */
  saveScores: (id: string, scores: Review["scores"]) => Promise<ApplicationDetail>;
  addNote: (id: string, text: string) => Promise<ApplicationDetail>;
  /**
   * Decides on every one of these, or on none if it fails. Null takes a decision back, except from
   * applications with a released one, which the hacker has already seen. Returns those it changed.
   */
  decide: (ids: string[], decision: Decision | null) => Promise<ApplicationDetail[]>;
  /**
   * Shows every waiting decision to its hacker at once. `version` is the `unreleasedVersion` that
   * the admin confirmed, so a decision made in the meantime isn't released unseen.
   */
  release: (version: string) => Promise<ReleaseResult>;
};
