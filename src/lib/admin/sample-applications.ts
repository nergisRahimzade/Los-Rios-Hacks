import { event } from "../../../content/event";
import { colleges } from "../../../content/colleges";
import { criteria, HIGHEST_SCORE, LOWEST_SCORE } from "../../../content/scoring";
import { cleanAnswers, type Answers } from "@/lib/validation/application";
import { isDecision } from "./decision";
import type { AdminStatus, ApplicationDetail, ApplicationRow, Note, Review } from "./types";

/**
 * 100 made-up applications, the same ones every time (DA-7). The admin preview shows them, and
 * `npm run seed:build` turns them into supabase/seed/fake-applications.sql for the test database.
 */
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

/** Lowest and highest typical sample score for each status. */
const scoreRange: Record<AdminStatus, [number, number] | null> = {
  submitted: null,
  in_review: [1.5, 5],
  accepted: [3.8, 5],
  waitlisted: [3, 3.8],
  rejected: [1, 3],
};

const reasons = [
  "I’ve never been to a hackathon and I want to see what I can finish in one weekend.",
  "My friends and I keep talking about an app that helps students share rides between campuses. I’d like a weekend, some mentors and a deadline to finally build it.",
  "I want to meet people from the other colleges.",
  "I’m changing careers after six years in a kitchen. I’ve taken two programming classes, and I learn best when I’m building something real with other people. I’d especially like to try working with maps and live data, because every restaurant I worked in wasted food that a shelter down the street could have used.\n\nI also want practice explaining my ideas to people who don’t know me. That’s the part of tech that scares me most, so I’d rather start now.",
];
/** Close to the 900-character limit, to test long answers everywhere they show. */
reasons.push(
  [
    "I’m a second-year nursing student, and I’ve noticed how much of a shift goes into paperwork that a small tool could make faster.",
    "Last semester I taught myself enough Python to clean up the spreadsheet our clinic uses for supply counts, and it saved my supervisor about an hour a week.",
    "That made me curious about what I could build with a real team, a mentor and a deadline.",
    "I want to learn how people who build software every day plan a project, split up the work and decide what to leave out when time runs short.",
    "I also want to meet students from the other Los Rios colleges, because I usually only see people from my own program.",
    "If my team builds something useful for nurses, I’d love to show it to my instructors afterward and keep working on it over the summer, even if it starts out rough.",
    "My plan is to bring a notebook full of ideas and leave with at least one of them working.",
  ].join(" "),
);

const projects = [
  "A small website for my mom’s bakery. The hardest part was the order form, and I rewrote it three times until she could use it without calling me.",
  "I built a bookshelf.",
  "For my statistics class I measured how long people wait for the light rail at four stations. I collected the times by hand for two weeks, cleaned them up in a spreadsheet and made a map. I learned that the schedule is right on average and wrong almost every day.",
  "A plant watering reminder made with an old phone. It only worked about half the time, but I learned how sensors talk to a program, and my fern is still alive.",
];
const majors = ["Computer science", "Undecided", "Nursing", "Graphic design", "Mathematics"];
const pick = <Item>(items: Item[], index: number) => items[index % items.length];

const HOUR = 60 * 60 * 1000;
const firstSubmission = Date.parse(event.startDate) - 90 * 24 * HOUR;

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[^a-z]/gi, "")
    .toLowerCase();

export const sampleDrafts = 14;

function sampleReviews(status: AdminStatus, index: number, submittedAt: number): Review[] {
  const range = scoreRange[status];
  if (!range) return [];
  const [low, high] = range;
  const typical = low + ((high - low) * ((index * 13) % 41)) / 40;
  return ["Sample reviewer A", "Sample reviewer B"].slice(index % 3 === 0 ? 1 : 0).map(
    (reviewer, turn) => ({
      reviewer,
      isYou: false,
      scores: Object.fromEntries(
        criteria.map(({ id }, place) => {
          const score = Math.round(typical + ((index + place + turn) % 3) * 0.5 - 0.5);
          return [id, Math.min(HIGHEST_SCORE, Math.max(LOWEST_SCORE, score))];
        }),
      ),
      savedAt: new Date(submittedAt + (30 + turn * 5) * HOUR).toISOString(),
    }),
  );
}

function sampleNotes(status: AdminStatus, index: number, submittedAt: number): Note[] {
  if (status === "submitted" || index % 4 !== 1) return [];
  return [
    {
      author: "Sample reviewer A",
      text: "Would do well on a team with a mentor.",
      writtenAt: new Date(submittedAt + 31 * HOUR).toISOString(),
    },
  ];
}

/** Some leave every optional question blank. */
function sampleAnswers(index: number, first: string, last: string, email: string): Answers {
  const place = pick(schools, index * 5 + Math.floor(index / 8));
  const isGraduate = index % 9 === 4;
  const optional: Answers =
    index % 3 === 2
      ? {}
      : {
          accessibility: index % 6 === 0 ? "A seat near the front." : "",
          travelingFrom: "Sacramento, California",
          resume: "resume.pdf",
          portfolio: `example.com/${plain(first)}`,
          gender: "prefer-not",
          ethnicity: ["prefer-not"],
          shareResume: index % 2 === 0 ? "yes" : "",
        };
  return {
    firstName: first,
    lastName: last,
    email,
    phone: `(916) 555-01${String(index).padStart(2, "0")}`,
    isAdult: "yes",
    studentStatus: isGraduate ? "graduate" : "student",
    school: place.school,
    schoolOther: place.schoolName,
    levelOfStudy: index % 4 === 3 ? "undergraduate" : "two-year",
    graduationMonth: isGraduate ? "12" : "05",
    graduationYear: isGraduate ? "2025" : String(2027 + (index % 3)),
    major: pick(majors, index),
    hackathons: pick(["0", "0", "1", "2-3", "4+"], index),
    technicalBackground: pick(["new", "learning", "projects", "work"], index),
    whyAttend: pick(reasons, index),
    proudProject: pick(projects, index + Math.floor(index / 4)),
    shirtSize: pick(["S", "M", "L", "XL"], index),
    dietary: pick([["none"], ["vegetarian"], ["halal"], ["none"]], index),
    emergencyName: "Sample contact",
    emergencyPhone: "(916) 555-0199",
    emergencyRelationship: "Friend",
    agreeConduct: "yes",
    agreePrivacy: "yes",
    agreeAccurate: "yes",
    ...optional,
  };
}

export type SampleApplication = Omit<ApplicationRow, "score" | "released"> & {
  decided: ApplicationDetail["decided"];
  answers: Answers;
  reviews: Review[];
  notes: Note[];
};

export const sampleApplications: SampleApplication[] = Array.from({ length: 100 }, (_, index) => {
  const first = firstNames[index % firstNames.length];
  const last = lastNames[(index * 3 + Math.floor(index / firstNames.length)) % lastNames.length];
  const status = statuses[(index * 7) % statuses.length];
  const email = `${plain(first)}.${plain(last)}${index + 1}@example.com`;
  const submittedAt = firstSubmission + index * 7.3 * HOUR;
  return {
    id: String(index + 1).padStart(3, "0"),
    name: `${first} ${last}`,
    email,
    ...pick(schools, index * 5 + Math.floor(index / 8)),
    status,
    submittedAt: new Date(submittedAt).toISOString(),
    answers: cleanAnswers(sampleAnswers(index, first, last, email)),
    decided: isDecision(status)
      ? { by: "Sample reviewer B", at: new Date(submittedAt + 40 * HOUR).toISOString() }
      : null,
    reviews: sampleReviews(status, index, submittedAt),
    notes: sampleNotes(status, index, submittedAt),
  };
});
