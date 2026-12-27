import { colleges } from "../../../content/colleges";

/**
 * Every application question, in order. Draft list from the task plan, waiting for organizer
 * approval (DA-1). Edit this file to change a question and the form follows.
 *
 * Saved drafts are stored under each `id` and option `value`, so change labels freely but keep
 * those the same once real hackers have started applying.
 */
export type Option = {
  value: string;
  label: string;
  /** For answers like "None": picking it clears the others. */
  alone?: boolean;
};

export type Question = {
  id: string;
  label: string;
  hint?: string;
  /** A page to read before answering, shown under the question. Opens in a new tab. */
  link?: { href: string; label: string };
  /** Makes the question required. This is the message shown when it's blank. */
  required?: string;
  /** Hidden from reviewers while they score, so it can't sway them (DA-9). */
  sensitive?: true;
  /** Only ask when another question has this answer, or any answer if `is` is left out. */
  showIf?: { id: string; is?: string };
} & (
  | { kind: "text"; format?: "email" | "phone" | "link"; autoComplete?: string }
  | { kind: "long"; limit: number }
  | { kind: "select"; options: Option[] }
  | { kind: "checklist"; options: Option[] }
  | { kind: "confirm" }
  /** The answer is the name of the uploaded file. */
  | { kind: "resume" }
);

export type Step = {
  id: string;
  title: string;
  groups: { title?: string; note?: string; questions: Question[] }[];
};

/** Earliest graduation month for a recent graduate: two years before the event. */
export const GRADUATED_SINCE = { month: "2025-04", label: "April 2025" };
const LAST_GRADUATION_YEAR = 2035;

const same = (labels: string[]): Option[] => labels.map((label) => ({ value: label, label }));
const other: Option = { value: "other", label: "Other" };
const preferNot: Option = { value: "prefer-not", label: "Prefer not to say", alone: true };

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((label, index) => ({ value: String(index + 1).padStart(2, "0"), label }));

const firstYear = Number(GRADUATED_SINCE.month.slice(0, 4));
const years = same(
  Array.from({ length: LAST_GRADUATION_YEAR - firstYear + 1 }, (_, index) =>
    String(firstYear + index),
  ),
);

/** Admins filter by the same list. */
export const schoolOptions: Option[] = [
  ...same([
    ...colleges.map((college) => college.name),
    "Sacramento State",
    "Sierra College",
    "UC Davis",
  ]),
  other,
];

export const steps: Step[] = [
  {
    id: "about-you",
    title: "About you",
    groups: [
      {
        questions: [
          {
            id: "firstName",
            kind: "text",
            label: "First name",
            autoComplete: "given-name",
            required: "Enter your first name.",
          },
          {
            id: "lastName",
            kind: "text",
            label: "Last name",
            autoComplete: "family-name",
            required: "Enter your last name.",
          },
          {
            id: "email",
            kind: "text",
            format: "email",
            label: "Email",
            autoComplete: "email",
            required: "Enter your email address.",
          },
          {
            id: "phone",
            kind: "text",
            format: "phone",
            label: "Phone",
            autoComplete: "tel",
            required: "Enter your phone number.",
          },
          {
            id: "isAdult",
            kind: "confirm",
            label: "I am 18 or older",
            required: "You need to be 18 or older to apply.",
          },
        ],
      },
    ],
  },
  {
    id: "education",
    title: "Education",
    groups: [
      {
        questions: [
          {
            id: "studentStatus",
            kind: "select",
            label: "Are you a student or a recent graduate?",
            options: [
              { value: "student", label: "Current student" },
              {
                value: "graduate",
                label: `Recent graduate (${GRADUATED_SINCE.label} or later)`,
              },
            ],
            required: "Choose the one that fits you.",
          },
          {
            id: "school",
            kind: "select",
            label: "School",
            hint: "Recent graduates, choose the school you graduated from.",
            options: schoolOptions,
            required: "Choose your school.",
          },
          {
            id: "schoolOther",
            kind: "text",
            label: "School name",
            showIf: { id: "school", is: "other" },
            required: "Enter your school’s name.",
          },
          {
            id: "levelOfStudy",
            kind: "select",
            label: "Level of study",
            options: [
              { value: "two-year", label: "Community or two-year college" },
              { value: "undergraduate", label: "Undergraduate at a four-year university" },
              { value: "graduate-school", label: "Graduate school" },
              other,
            ],
            required: "Choose your level of study.",
          },
          {
            id: "levelOfStudyOther",
            kind: "text",
            label: "Describe your level of study",
            showIf: { id: "levelOfStudy", is: "other" },
            required: "Describe your level of study.",
          },
          {
            id: "graduationMonth",
            kind: "select",
            label: "Graduation month",
            hint: "Your best guess is fine if you haven’t graduated yet.",
            options: months,
            required: "Choose a month.",
          },
          {
            id: "graduationYear",
            kind: "select",
            label: "Graduation year",
            options: years,
            required: "Choose a year.",
          },
          {
            id: "major",
            kind: "text",
            label: "Major",
            hint: "Undecided is fine too.",
            required: "Enter your major, or “Undecided”.",
          },
        ],
      },
    ],
  },
  {
    id: "experience",
    title: "Experience",
    groups: [
      {
        note: "First-time hackers are welcome. These answers help us plan.",
        questions: [
          {
            id: "hackathons",
            kind: "select",
            label: "How many hackathons have you attended?",
            options: [
              { value: "0", label: "None yet" },
              { value: "1", label: "1" },
              { value: "2-3", label: "2 or 3" },
              { value: "4+", label: "4 or more" },
            ],
            required: "Choose how many hackathons you’ve attended.",
          },
          {
            id: "technicalBackground",
            kind: "select",
            label: "Technical background",
            options: [
              { value: "new", label: "New to coding" },
              { value: "learning", label: "Learning through classes or tutorials" },
              { value: "projects", label: "Built projects of my own" },
              { value: "work", label: "Internship or work experience" },
            ],
            required: "Choose the closest match.",
          },
        ],
      },
      {
        title: "Short answers",
        questions: [
          {
            id: "whyAttend",
            kind: "long",
            label: "Why do you want to attend?",
            limit: 900,
            required: "Tell us why you want to attend.",
          },
          {
            id: "proudProject",
            kind: "long",
            label: "Describe a project you are proud of.",
            hint: "It doesn’t have to be about coding.",
            limit: 900,
            required: "Describe a project you’re proud of.",
          },
        ],
      },
    ],
  },
  {
    id: "event-details",
    title: "Event details",
    groups: [
      {
        questions: [
          {
            id: "shirtSize",
            kind: "select",
            label: "Shirt size",
            options: same(["XS", "S", "M", "L", "XL", "2XL", "3XL"]),
            required: "Choose a shirt size.",
          },
          {
            id: "dietary",
            sensitive: true,
            kind: "checklist",
            label: "Dietary restrictions",
            hint: "Choose all that apply.",
            options: [
              { value: "none", label: "None", alone: true },
              { value: "vegetarian", label: "Vegetarian" },
              { value: "vegan", label: "Vegan" },
              { value: "halal", label: "Halal" },
              { value: "kosher", label: "Kosher" },
              { value: "gluten-free", label: "Gluten-free" },
              { value: "dairy-free", label: "Dairy-free" },
              { value: "nut-allergy", label: "Nut allergy" },
              other,
            ],
            required: "Choose at least one, or “None”.",
          },
          {
            id: "dietaryOther",
            sensitive: true,
            kind: "text",
            label: "Other dietary restrictions",
            showIf: { id: "dietary", is: "other" },
            required: "Tell us about your other dietary restrictions.",
          },
          {
            id: "accessibility",
            sensitive: true,
            kind: "long",
            label: "Accessibility needs",
            hint: "Anything that would help you take part.",
            limit: 500,
          },
          {
            id: "travelingFrom",
            kind: "text",
            label: "Where are you traveling from?",
            hint: "City and state.",
          },
        ],
      },
      {
        title: "Emergency contact",
        note: "Someone we can call if something happens to you at the event.",
        questions: [
          {
            id: "emergencyName",
            sensitive: true,
            kind: "text",
            label: "Emergency contact’s name",
            required: "Enter your emergency contact’s name.",
          },
          {
            id: "emergencyPhone",
            sensitive: true,
            kind: "text",
            format: "phone",
            label: "Emergency contact’s phone",
            required: "Enter your emergency contact’s phone number.",
          },
          {
            id: "emergencyRelationship",
            sensitive: true,
            kind: "text",
            label: "Their relationship to you",
            hint: "For example, parent or friend.",
            required: "Enter how you know them.",
          },
        ],
      },
    ],
  },
  {
    id: "optional",
    title: "Optional extras",
    groups: [
      {
        title: "Resume and links",
        note: "Everything on this step is optional.",
        questions: [
          { id: "resume", kind: "resume", label: "Resume" },
          { id: "portfolio", kind: "text", format: "link", label: "GitHub or portfolio" },
          { id: "linkedin", kind: "text", format: "link", label: "LinkedIn" },
          { id: "discord", kind: "text", label: "Discord username" },
        ],
      },
      {
        title: "Demographics",
        note: "These answers are hidden while applications are scored.",
        questions: [
          {
            id: "gender",
            sensitive: true,
            kind: "select",
            label: "Gender",
            options: [
              { value: "woman", label: "Woman" },
              { value: "man", label: "Man" },
              { value: "non-binary", label: "Non-binary" },
              { value: "other", label: "Another gender" },
              preferNot,
            ],
          },
          {
            id: "ethnicity",
            sensitive: true,
            kind: "checklist",
            label: "Race or ethnicity",
            hint: "Choose all that apply.",
            options: [
              { value: "native", label: "American Indian or Alaska Native" },
              { value: "asian", label: "Asian" },
              { value: "black", label: "Black or African American" },
              { value: "latino", label: "Hispanic or Latino" },
              { value: "mena", label: "Middle Eastern or North African" },
              { value: "pacific", label: "Native Hawaiian or Pacific Islander" },
              { value: "white", label: "White" },
              { value: "other", label: "Another race or ethnicity" },
              preferNot,
            ],
          },
        ],
      },
    ],
  },
  {
    id: "agreements",
    title: "Agreements",
    groups: [
      {
        questions: [
          {
            id: "agreeConduct",
            kind: "confirm",
            label: "I agree to the code of conduct",
            hint: "The organizers are still writing it. It will be linked here.",
            required: "You need to agree to the code of conduct to apply.",
          },
          {
            id: "agreePrivacy",
            kind: "confirm",
            label: "I have read the privacy notice",
            link: { href: "/privacy", label: "Read the privacy notice" },
            required: "You need to read the privacy notice to apply.",
          },
          {
            id: "agreeAccurate",
            kind: "confirm",
            label: "My answers are accurate",
            required: "Confirm that your answers are accurate.",
          },
          {
            id: "shareResume",
            kind: "confirm",
            label: "Share my resume with sponsors",
            hint: "Optional. It doesn’t affect your application.",
            showIf: { id: "resume" },
          },
        ],
      },
    ],
  },
];
