import type { Answers } from "@/lib/validation/application";

/**
 * What a hacker may know about their application. Until decisions are released, the API must send
 * "in_review", even when an admin has already decided.
 */
export type HackerStatus =
  | "draft"
  | "received"
  | "in_review"
  | "accepted"
  | "waitlisted"
  | "not_accepted";

export type SavedApplication = {
  /** Empty for a new application. */
  answers: Answers;
  /** When it was submitted, as an ISO date. Null while it's still a draft. */
  submittedAt: string | null;
  status: HackerStatus;
};

/** "locked" means the application was already submitted, so nothing was changed. */
export type SaveResult = "saved" | "locked";

export type SubmitResult =
  | { status: "submitted"; submittedAt: string }
  | { status: "error"; code: "incomplete" | "closed" | "too-many" };

/** What the form needs. BE-5, BE-6 and BE-7 replace the mock with the API behind this same shape. */
export type ApplicationService = {
  load: (email: string) => Promise<SavedApplication>;
  /** Saves only the answers that changed, so two open tabs don't undo each other's work. */
  save: (email: string, changes: Answers) => Promise<SaveResult>;
  /** Stores the file. Its name is saved separately, as the answer to the resume question. */
  uploadResume: (email: string, file: File) => Promise<void>;
  removeResume: (email: string) => Promise<void>;
  /** Checks the saved answers again, keeps only what `cleanAnswers` returns, then locks them. */
  submit: (email: string) => Promise<SubmitResult>;
};
