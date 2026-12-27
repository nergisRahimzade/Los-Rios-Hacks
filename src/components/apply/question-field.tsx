import { ExternalLink } from "@/components/ui/external-link";
import { Checkbox, CheckboxGroup, Select, TextArea, TextInput } from "@/components/ui/field";
import { listOf, textOf, type Answer, type Answers } from "@/lib/validation/application";
import type { Option, Question } from "@/lib/validation/application-questions";
import { ResumeField } from "./resume-field";

const inputs = {
  email: { type: "email" },
  phone: { type: "tel" },
  link: { type: "text", inputMode: "url", autoCapitalize: "none", spellCheck: false },
} as const;

/** Adds or removes one option, keeping "None"-style options on their own. */
function toggle(options: Option[], chosen: string[], value: string) {
  if (chosen.includes(value)) return chosen.filter((item) => item !== value);
  const isAlone = (item: string) => options.find((option) => option.value === item)?.alone;
  return isAlone(value) ? [value] : [...chosen.filter((item) => !isAlone(item)), value];
}

type QuestionFieldProps = {
  question: Question;
  answers: Answers;
  error?: string;
  onAnswer: (id: string, answer: Answer) => void;
  /** The signed-in account, which the resume is stored under. */
  email: string;
  uploading: boolean;
  onUploadingChange: (uploading: boolean) => void;
};

/** Draws the right input for a question. */
export function QuestionField(props: QuestionFieldProps) {
  const { question, answers, error, onAnswer } = props;
  const { id, label, hint } = question;
  const shared = { name: id, label, hint, error, required: Boolean(question.required) };
  const value = textOf(answers, id);

  switch (question.kind) {
    case "text":
      return (
        <TextInput
          {...shared}
          {...(question.format && inputs[question.format])}
          autoComplete={question.autoComplete ?? "off"}
          value={value}
          onChange={(event) => onAnswer(id, event.target.value)}
        />
      );
    case "long":
      return (
        <TextArea
          {...shared}
          rows={question.limit > 500 ? 6 : 3}
          limit={question.limit}
          value={value}
          onChange={(event) => onAnswer(id, event.target.value)}
        />
      );
    case "select":
      return (
        <Select
          {...shared}
          options={question.options}
          value={question.options.some((option) => option.value === value) ? value : ""}
          onChange={(event) => onAnswer(id, event.target.value)}
        />
      );
    case "checklist": {
      const chosen = listOf(answers, id);
      return (
        <CheckboxGroup
          {...shared}
          options={question.options}
          chosen={chosen}
          onToggle={(option) => onAnswer(id, toggle(question.options, chosen, option))}
        />
      );
    }
    case "resume":
      return (
        <ResumeField
          email={props.email}
          name={id}
          label={label}
          fileName={value}
          busy={props.uploading}
          onBusyChange={props.onUploadingChange}
          onChange={(fileName) => onAnswer(id, fileName)}
        />
      );
    case "confirm":
      return (
        <div>
          <Checkbox
            {...shared}
            checked={value === "yes"}
            onChange={(event) => onAnswer(id, event.target.checked ? "yes" : "")}
          />
          {question.link && (
            // A new tab, so the form stays where it was.
            <p className="pl-8 text-base">
              <ExternalLink href={question.link.href} className="font-semibold underline">
                {question.link.label}
              </ExternalLink>
            </p>
          )}
        </div>
      );
  }
}
