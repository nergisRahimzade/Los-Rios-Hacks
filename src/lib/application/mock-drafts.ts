import { readRecord, readText, saveRecord, saveText } from "@/lib/preview-storage";
import { cleanAnswers, isReady, type Answer } from "@/lib/validation/application";
import { currentPeriod } from "./period";
import type { ApplicationService } from "./types";

/**
 * Stand-in for BE-5, BE-6 and BE-7. Applications live in this browser only, readable by anyone who
 * uses it. Resume files aren't kept, and nothing is sent.
 */
const answersKey = (email: string) => `preview-application:${email}`;
const submittedKey = (email: string) => `preview-submitted:${email}`;

const wait = () => new Promise((resolve) => setTimeout(resolve, 400));

const readAnswers = (email: string) => readRecord<Answer>(answersKey(email));
const readSubmittedAt = (email: string) => readText(submittedKey(email));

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
    saveRecord(answersKey(email), { ...readAnswers(email), ...changes });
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
    const answers = readAnswers(email);
    if (!isReady(answers)) return { status: "error", code: "incomplete" };
    const submittedAt = new Date().toISOString();
    saveRecord(answersKey(email), cleanAnswers(answers));
    saveText(submittedKey(email), submittedAt);
    return { status: "submitted", submittedAt };
  },
};
