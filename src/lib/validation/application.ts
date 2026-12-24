import { GRADUATED_SINCE, steps, type Question, type Step } from "./application-questions";
import { isEmail } from "./email";
import { countCharacters } from "./text";

/** The rules for application answers. The form uses them now, and the API should import them too. */

/** A checklist holds a list. A ticked confirmation holds "yes". */
export type Answer = string | string[];
export type Answers = Record<string, Answer>;
export type Errors = Record<string, string>;

export const TEXT_LIMIT = 200;

export function textOf(answers: Answers, id: string): string {
  const answer = answers[id];
  return typeof answer === "string" ? answer : "";
}

export function listOf(answers: Answers, id: string): string[] {
  const answer = answers[id];
  return Array.isArray(answer) ? answer : [];
}

function isLink(value: string) {
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
    return /^https?:$/.test(url.protocol) && /[^.]\.[^.]/.test(url.hostname) && !url.username;
  } catch {
    return false;
  }
}

function isPhone(value: string) {
  const digits = value.replace(/\D/g, "").length;
  return /^[\d\s()+.-]+$/.test(value) && digits >= 10 && digits <= 15;
}

const formats = {
  email: { test: isEmail, message: "Enter a full email address, like name@example.com." },
  phone: { test: isPhone, message: "Enter a phone number with its area code." },
  link: { test: isLink, message: "Enter a web address, like github.com/yourname." },
};

function isShown({ showIf }: Question, answers: Answers) {
  if (!showIf) return true;
  const given = [textOf(answers, showIf.id), ...listOf(answers, showIf.id)].filter(Boolean);
  return showIf.is === undefined ? given.length > 0 : given.includes(showIf.is);
}

export function shownQuestions(questions: Question[], answers: Answers) {
  return questions.filter((question) => isShown(question, answers));
}

const questionsIn = (step: Step, answers: Answers) =>
  step.groups.flatMap((group) => shownQuestions(group.questions, answers));

function isAnswered(question: Question, answers: Answers) {
  const value = textOf(answers, question.id);
  switch (question.kind) {
    case "checklist":
      return listOf(answers, question.id).some((item) =>
        question.options.some((option) => option.value === item),
      );
    case "select":
      return question.options.some((option) => option.value === value);
    case "confirm":
      return value === "yes";
    default:
      return value.trim() !== "";
  }
}

function findError(question: Question, answers: Answers): string | undefined {
  if (!isAnswered(question, answers)) return question.required;
  if (question.kind !== "text" && question.kind !== "long") return undefined;

  const value = textOf(answers, question.id).trim();
  const limit = question.kind === "long" ? question.limit : TEXT_LIMIT;
  const extra = countCharacters(value) - limit;
  if (extra > 0) return `Shorten this by ${extra} ${extra === 1 ? "character" : "characters"}.`;
  if (question.kind === "text" && question.format) {
    const format = formats[question.format];
    if (!format.test(value)) return format.message;
  }
  return undefined;
}

/** This month in Sacramento, like "2027-04". */
function currentMonth() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
  }).formatToParts();
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}`;
}

/** Checks that the graduation date fits a current student or an eligible recent graduate. */
function findGraduationError(answers: Answers): string | undefined {
  const graduation = `${textOf(answers, "graduationYear")}-${textOf(answers, "graduationMonth")}`;
  const isPast = graduation < currentMonth();
  const isFuture = graduation > currentMonth();

  if (textOf(answers, "studentStatus") === "graduate") {
    if (isFuture) return "This date hasn’t happened yet. If you’re still studying, choose “Current student”.";
    if (graduation < GRADUATED_SINCE.month) {
      return `Recent graduates need to have graduated in ${GRADUATED_SINCE.label} or later.`;
    }
  } else if (isPast) {
    return "This date has passed. If you’ve graduated, choose “Recent graduate”.";
  }
  return undefined;
}

/** The problems on one step, by question id. Empty when the step is complete. */
export function findErrors(step: Step, answers: Answers): Errors {
  const errors: Errors = {};
  for (const question of questionsIn(step, answers)) {
    const error = findError(question, answers);
    if (error) errors[question.id] = error;
  }
  if (step.id === "education" && !["studentStatus", "graduationMonth", "graduationYear"].some((id) => id in errors)) {
    const error = findGraduationError(answers);
    if (error) errors.graduationYear = error;
  }
  return errors;
}

export const isComplete = (step: Step, answers: Answers) =>
  Object.keys(findErrors(step, answers)).length === 0;

export const isStarted = (step: Step, answers: Answers) =>
  questionsIn(step, answers).some((question) => isAnswered(question, answers));

/** Whether every step is complete, so the application can be submitted. */
export const isReady = (answers: Answers) => steps.every((step) => isComplete(step, answers));

/** The answer in words, or undefined when there isn't one. */
export function describeAnswer(question: Question, answers: Answers): string | undefined {
  if (question.kind === "confirm") return isAnswered(question, answers) ? "Yes" : "No";
  if (!isAnswered(question, answers)) return undefined;
  const value = textOf(answers, question.id);
  switch (question.kind) {
    case "select":
      return question.options.find((option) => option.value === value)?.label;
    case "checklist": {
      const chosen = listOf(answers, question.id);
      return question.options
        .filter((option) => chosen.includes(option.value))
        .map((option) => option.label)
        .join(", ");
    }
    default:
      return value.trim();
  }
}
