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

/** What the admin page needs. BE-9 replaces the mock with the API behind this same shape. */
export type AdminService = {
  list: (query: ListQuery) => Promise<ApplicationList>;
};
