import { isReady, type Answers } from "@/lib/validation/application";
import { currentPeriod } from "./period";
import type { ApplicationService } from "./types";

/**
 * Stand-in for BE-5, BE-6 and BE-7. Applications live in this browser only, readable by anyone who
 * uses it. Resume files aren't kept, and nothing is sent.
 */
const answersKey = (email: string) => `preview-application:${email}`;
const submittedKey = (email: string) => `preview-submitted:${email}`;

const wait = () => new Promise((resolve) => setTimeout(resolve, 400));

function readAnswers(email: string): Answers {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(answersKey(email)) ?? "{}");
    return saved && typeof saved === "object" ? (saved as Answers) : {};
  } catch {
    return {};
  }
}

const readSubmittedAt = (email: string) => localStorage.getItem(submittedKey(email));

export const mockApplications: ApplicationService = {
  async load(email) {
    const submittedAt = readSubmittedAt(email);
    return {
      answers: readAnswers(email),
      submittedAt,
      status: submittedAt ? "received" : "draft",
    };
  },

  async save(email, changes) {
    if (readSubmittedAt(email)) return "locked";
    localStorage.setItem(answersKey(email), JSON.stringify({ ...readAnswers(email), ...changes }));
    return "saved";
  },

  async uploadResume() {
    await wait();
  },

  async removeResume() {},

  async submit(email) {
    await wait();
    const earlier = readSubmittedAt(email);
    if (earlier) return { status: "submitted", submittedAt: earlier };
    if (currentPeriod() !== "open") return { status: "error", code: "closed" };
    if (!isReady(readAnswers(email))) return { status: "error", code: "incomplete" };
    const submittedAt = new Date().toISOString();
    localStorage.setItem(submittedKey(email), submittedAt);
    return { status: "submitted", submittedAt };
  },
};
