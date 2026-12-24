import type { Answers } from "@/lib/validation/application";
import type { DraftService } from "./types";

/** Stand-in for BE-5. Drafts live in this browser only, readable by anyone who uses it. */
const keyFor = (email: string) => `preview-application:${email}`;

function read(email: string): Answers {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(keyFor(email)) ?? "{}");
    return saved && typeof saved === "object" ? (saved as Answers) : {};
  } catch {
    return {};
  }
}

export const mockDrafts: DraftService = {
  async load(email) {
    return read(email);
  },

  async save(email, changes) {
    localStorage.setItem(keyFor(email), JSON.stringify({ ...read(email), ...changes }));
  },
};
