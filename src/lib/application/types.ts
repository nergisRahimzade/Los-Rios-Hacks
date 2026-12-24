import type { Answers } from "@/lib/validation/application";

/** What the form needs. BE-5 replaces the mock with the API behind this same shape. */
export type DraftService = {
  /** The account's saved answers. Empty for a new application. */
  load: (email: string) => Promise<Answers>;
  /** Saves only the answers that changed, so two open tabs don't undo each other's work. */
  save: (email: string, changes: Answers) => Promise<void>;
};
