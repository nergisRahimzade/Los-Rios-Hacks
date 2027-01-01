import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Answers } from "@/lib/validation/application";
import type { Step } from "@/lib/validation/application-questions";
import { AnswerSummary } from "./answer-summary";
import type { SubmitError } from "./use-draft";

const messages: Record<SubmitError, string> = {
  incomplete: "Some answers still need fixing. Refresh this page to see which ones.",
  closed: "Applications are closed, so this wasn’t submitted.",
  "too-many": "You’ve tried to submit many times in a short while. Wait an hour and try again.",
  failed: "Your application wasn’t submitted. Check your connection and try again.",
};

type ReviewStepProps = {
  answers: Answers;
  /** True while a resume is still uploading. */
  busy: boolean;
  onEdit: (step: Step) => void;
  onSubmit: () => Promise<SubmitError | void>;
};

/** The last look before submitting. */
export function ReviewStep({ answers, busy, onEdit, onSubmit }: ReviewStepProps) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<SubmitError>();

  async function handleSubmit() {
    setSending(true);
    setError(undefined);
    const problem = await onSubmit();
    setError(problem ?? undefined);
    setSending(false);
  }

  return (
    <>
      <p className="mt-2">Check everything before you submit.</p>
      <AnswerSummary answers={answers} onEdit={onEdit} disabled={sending} />
      <div className="ui-rule mt-8 border-t-2 border-night/20 pt-6">
        <p>You can’t change your answers after you submit.</p>
        <div role="alert">
          {error && <p className="mt-2 font-semibold text-ember">{messages[error]}</p>}
        </div>
        <Button className="mt-4" loading={sending || busy} onClick={handleSubmit}>
          Submit application
        </Button>
      </div>
    </>
  );
}
