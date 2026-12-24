import { event } from "../../../content/event";
import { colleges } from "../../../content/colleges";
import type { AdminStatus, ApplicationRow } from "./types";

/** Made-up applicants, the same ones every time. DA-7 replaces them with full applications. */
const firstNames = [
  "Amara", "Ben", "Camila", "Dmitri", "Elena", "Farid", "Grace", "Hiro", "Imani", "José",
  "Kavya", "Liam", "Mei", "Noah", "Olivia", "Priya", "Quinn", "Rosa", "Samuel", "Thuy",
];
const lastNames = ["Okafor", "Nguyen", "García", "Patel", "Kowalski", "Tran", "O’Brien"];

const schools = [
  ...colleges.map(({ name }) => ({ school: name, schoolName: name })),
  { school: "Sacramento State", schoolName: "Sacramento State" },
  { school: "UC Davis", schoolName: "UC Davis" },
  { school: "other", schoolName: "San Joaquin Delta College" },
  { school: "other", schoolName: "California State University Maritime Academy" },
];

const statuses: AdminStatus[] = [
  "submitted", "in_review", "accepted", "submitted", "in_review",
  "waitlisted", "submitted", "in_review", "accepted", "rejected",
];

/** Lowest and highest sample score for each status. */
const scoreRange: Record<AdminStatus, [number, number] | null> = {
  submitted: null,
  in_review: [1.5, 5],
  accepted: [3.8, 5],
  waitlisted: [3, 3.8],
  rejected: [1, 3],
};

function sampleScore(status: AdminStatus, index: number) {
  const range = scoreRange[status];
  if (!range) return null;
  const [low, high] = range;
  return Math.round((low + ((high - low) * ((index * 13) % 41)) / 40) * 10) / 10;
}

const HOUR = 60 * 60 * 1000;
const firstSubmission = Date.parse(event.startDate) - 90 * 24 * HOUR;

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[^a-z]/gi, "")
    .toLowerCase();

export const sampleDrafts = 14;

export const sampleApplications: ApplicationRow[] = Array.from({ length: 100 }, (_, index) => {
  const first = firstNames[index % firstNames.length];
  const last = lastNames[(index * 3 + Math.floor(index / firstNames.length)) % lastNames.length];
  const status = statuses[(index * 7) % statuses.length];
  return {
    id: String(index + 1).padStart(3, "0"),
    name: `${first} ${last}`,
    email: `${plain(first)}.${plain(last)}${index + 1}@example.com`,
    ...schools[(index * 5 + Math.floor(index / 8)) % schools.length],
    status,
    submittedAt: new Date(firstSubmission + index * 7.3 * HOUR).toISOString(),
    score: sampleScore(status, index),
  };
});
