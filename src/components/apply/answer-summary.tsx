import { Button } from "@/components/ui/button";
import { describeAnswer, shownQuestions, type Answers } from "@/lib/validation/application";
import { steps, type Step } from "@/lib/validation/application-questions";

type AnswerSummaryProps = {
  answers: Answers;
  /** Leave out to show the answers read-only. */
  onEdit?: (step: Step) => void;
  disabled?: boolean;
  /** Leaves out the questions reviewers must not see. */
  forReview?: boolean;
};

/** Every question with its answer, grouped by step. */
export function AnswerSummary({ answers, onEdit, disabled, forReview }: AnswerSummaryProps) {
  return steps.map((step) => (
    <section key={step.id} className="ui-rule mt-8 border-t-2 border-night/20 pt-5">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4">
        <h3 className="font-display text-xl font-black">{step.title}</h3>
        {onEdit && (
          <Button
            variant="quiet"
            disabled={disabled}
            aria-label={`Edit ${step.title}`}
            onClick={() => onEdit(step)}
          >
            Edit
          </Button>
        )}
      </div>
      <dl className="mt-2 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
        {step.groups
          .flatMap((group) => shownQuestions(group.questions, answers))
          .filter((question) => !(forReview && question.sensitive))
          .map((question) => (
            <div key={question.id} className={question.kind === "long" ? "sm:col-span-2" : undefined}>
              <dt className="text-base font-semibold">{question.label}</dt>
              <dd className="whitespace-pre-line wrap-anywhere">
                {describeAnswer(question, answers) ?? <em>Not answered</em>}
              </dd>
            </div>
          ))}
      </dl>
    </section>
  ));
}
