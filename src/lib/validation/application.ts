import { today } from "@/lib/sacramento-time";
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

/** The answer without padding or options that no longer exist. Undefined when there's nothing left. */
function cleanAnswer(question: Question, answers: Answers): Answer | undefined {
  const text = textOf(answers, question.id).trim();
  switch (question.kind) {
    case "checklist": {
      const chosen = listOf(answers, question.id);
      const values = question.options.map((option) => option.value);
      const kept = values.filter((value) => chosen.includes(value));
      return kept.length > 0 ? kept : undefined;
    }
    case "select":
      return question.options.some((option) => option.value === text) ? text : undefined;
    case "confirm":
      return text === "yes" ? text : undefined;
    default:
      return text || undefined;
  }
}

const isAnswered = (question: Question, answers: Answers) =>
  cleanAnswer(question, answers) !== undefined;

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

/** Checks that the graduation date fits a current student or an eligible recent graduate. */
function findGraduationError(answers: Answers): string | undefined {
  const graduation = `${textOf(answers, "graduationYear")}-${textOf(answers, "graduationMonth")}`;
  const thisMonth = today().slice(0, "2027-04".length);
  const isPast = graduation < thisMonth;
  const isFuture = graduation > thisMonth;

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

/** The problems on every step together, by question id. The API sends these when submit fails. */
export const findAllErrors = (answers: Answers): Errors =>
  Object.assign({}, ...steps.map((step) => findErrors(step, answers)));

export const isComplete = (step: Step, answers: Answers) =>
  Object.keys(findErrors(step, answers)).length === 0;

export const isStarted = (step: Step, answers: Answers) =>
  questionsIn(step, answers).some((question) => isAnswered(question, answers));

/**
 * The steps to show as finished. One with only optional questions can be left blank, so it counts
 * once a later step is started.
 */
export const finishedSteps = (answers: Answers) =>
  steps.filter(
    (step, index) =>
      isComplete(step, answers) && steps.slice(index).some((item) => isStarted(item, answers)),
  );

/** Whether every step is complete, so the application can be submitted. */
export const isReady = (answers: Answers) => steps.every((step) => isComplete(step, answers));

/**
 * What a submitted application should hold: the answers the hacker could see and check. A draft
 * also keeps ones that are hidden now, such as a school name typed before choosing a listed school.
 */
export function cleanAnswers(answers: Answers): Answers {
  const cleaned: Answers = {};
  for (const question of steps.flatMap((step) => questionsIn(step, answers))) {
    const answer = cleanAnswer(question, answers);
    if (answer !== undefined) cleaned[question.id] = answer;
  }
  return cleaned;
}

/** What reviewers may see. The API must send this, not the full answers. */
export function reviewAnswers(answers: Answers): Answers {
  const hidden = steps
    .flatMap((step) => step.groups.flatMap((group) => group.questions))
    .filter((question) => question.sensitive)
    .map((question) => question.id);
  return Object.fromEntries(Object.entries(answers).filter(([id]) => !hidden.includes(id)));
}

/** The answer in words, or undefined when there isn't one. */
export function describeAnswer(question: Question, answers: Answers): string | undefined {
  const answer = cleanAnswer(question, answers);
  if (question.kind === "confirm") return answer ? "Yes" : "No";
  if (question.kind !== "select" && question.kind !== "checklist") return answer?.toString();
  return question.options
    .filter((option) => [answer].flat().includes(option.value))
    .map((option) => option.label)
    .join(", ") || undefined;
}
