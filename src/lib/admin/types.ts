import type { Answers } from "@/lib/validation/application";

/** What admins see. Drafts are only counted, so they never appear in the list. */
export const adminStatuses = [
  "submitted",
  "in_review",
  "accepted",
  "waitlisted",
  "rejected",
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
};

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
};
