"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Button, ButtonLink } from "@/components/ui/button";
import { usePeriod } from "@/lib/application/use-period";
import { useSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { dateTimeLabel } from "@/lib/sacramento-time";
import { findErrors, finishedSteps, isComplete, shownQuestions } from "@/lib/validation/application";
import { steps } from "@/lib/validation/application-questions";
import { AnswerSummary } from "./answer-summary";
import { LoadState } from "./load-state";
import { PeriodMessage, periodTitles } from "./period-message";
import { QuestionField } from "./question-field";
import { ReviewStep } from "./review-step";
import { StepProgress } from "./step-progress";
import { useDraft, type SaveState } from "./use-draft";

/** The addresses after the last step. */
const REVIEW = "review";
const SUBMITTED = "submitted";

function SaveNote({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-3">
      {state === "saving" && <p>Saving…</p>}
      {state === "saved" && <p>Draft saved</p>}
      <div role="alert">
        {state === "failed" && (
          <p className="font-semibold text-ember">Your last changes aren’t saved.</p>
        )}
      </div>
      {state === "failed" && (
        <Button variant="quiet" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

function Application({ email }: { email: string }) {
  const { application, setAnswer, saveState, saveNow, submit, loadFailed, retryLoad } =
    useDraft(email);
  const period = usePeriod();
  const answers = application?.answers;
  const submittedAt = application?.submittedAt;
  const requested = useSearchParams().get("step");
  /** The step whose problems are showing, after someone tried to leave it. */
  const [checkedStep, setCheckedStep] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const lastShown = useRef<string>(undefined);

  // The address says which step is open. Without one, or when it's not reachable yet, open the
  // first unfinished step.
  const unfinished = answers ? steps.findIndex((step) => !isComplete(step, answers)) : 0;
  const furthest = unfinished === -1 ? steps.length : unfinished;
  const asked = steps.findIndex((step) => step.id === requested);
  const current = asked === -1 ? furthest : Math.min(asked, furthest);
  const isLoading = answers === undefined;

  // Then put that step in the address, so finishing its last answer doesn't move the page along.
  const currentId = submittedAt ? SUBMITTED : (steps[current]?.id ?? REVIEW);
  useEffect(() => {
    if (!isLoading && requested !== currentId) {
      window.history.replaceState(null, "", `?step=${currentId}`);
    }
  }, [requested, currentId, isLoading]);

  // Start each new step at its heading, but leave the page alone when it first opens.
  useEffect(() => {
    if (isLoading) return;
    if (lastShown.current !== undefined && lastShown.current !== currentId) heading.current?.focus();
    lastShown.current = currentId;
  }, [currentId, isLoading]);

  if (!answers || !period) return <LoadState failed={loadFailed} onRetry={retryLoad} />;
  if (!submittedAt && period !== "open") {
    return (
      <div className="text-lg">
        <h2 className="font-display text-2xl font-black">{periodTitles[period]}</h2>
        <div className="mt-2">
          <PeriodMessage period={period} />
        </div>
      </div>
    );
  }

  function open(stepId: string) {
    saveNow();
    setCheckedStep(undefined);
    window.history.pushState(null, "", `?step=${stepId}`);
  }

  const step = submittedAt ? undefined : steps[current];
  // Someone fixing one answer goes straight back to the review, not through every step again.
  const nextId = steps.every((item) => item === step || isComplete(item, answers))
    ? REVIEW
    : steps[current + 1]?.id;
  const errors = step && checkedStep === step.id ? findErrors(step, answers) : {};
  const errorCount = Object.keys(errors).length;

  function handleNext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!answers || !step || uploading) return;
    if (isComplete(step, answers)) {
      open(nextId);
      return;
    }
    const form = event.currentTarget;
    flushSync(() => setCheckedStep(step.id));
    form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }

  return (
    <div className="text-lg">
      {/* Only true of the browser-only mock, used when Supabase isn't set up. */}
      {!isSupabaseConfigured && (
        <p className="mb-6 rounded-xl bg-butter px-4 py-2 text-base">
          <strong>Preview:</strong> answers are saved only in this browser and aren’t sent to anyone,
          even after you submit. Resume files aren’t kept. Use made-up details.
        </p>
      )}
      {!submittedAt && (
        <StepProgress
          steps={steps}
          current={current}
          furthest={furthest}
          finished={finishedSteps(answers)}
          onOpen={(item) => open(item.id)}
        />
      )}
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-8 scroll-mt-40 font-display text-2xl font-black outline-none"
      >
        {submittedAt ? "Application submitted" : (step?.title ?? "Review your answers")}
      </h2>

      {step ? (
        <form key={step.id} noValidate onSubmit={handleNext} className="mt-4">
          {step.groups.map((group, index) => (
            <div key={group.title ?? index} className={index > 0 ? "mt-10" : undefined}>
              {group.title && <h3 className="font-display text-xl font-black">{group.title}</h3>}
              {group.note && <p className="mt-1 mb-4">{group.note}</p>}
              <div className={`flex flex-col gap-5 ${group.title && !group.note ? "mt-4" : ""}`}>
                {shownQuestions(group.questions, answers).map((question) => (
                  <QuestionField
                    key={question.id}
                    question={question}
                    answers={answers}
                    error={errors[question.id]}
                    onAnswer={setAnswer}
                    email={email}
                    uploading={uploading}
                    onUploadingChange={setUploading}
                  />
                ))}
              </div>
            </div>
          ))}
          <div role="alert" className="mt-6">
            {errorCount > 0 && (
              <p className="font-semibold text-ember">
                {errorCount === 1
                  ? "Fix the marked answer to continue."
                  : `Fix the ${errorCount} marked answers to continue.`}
              </p>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="submit" loading={uploading}>
              {nextId === REVIEW ? "Review answers" : "Next"}
            </Button>
            {current > 0 && (
              <Button variant="secondary" onClick={() => open(steps[current - 1].id)}>
                Back
              </Button>
            )}
            <SaveNote state={saveState} onRetry={saveNow} />
          </div>
        </form>
      ) : submittedAt ? (
        <>
          <p className="mt-2">
            You submitted this on {dateTimeLabel(submittedAt)}. Your answers can’t
            be changed anymore.
          </p>
          <ButtonLink href="/hacker-portal" className="mt-5">
            Check your status
          </ButtonLink>
          <AnswerSummary answers={answers} />
        </>
      ) : (
        <ReviewStep
          answers={answers}
          busy={uploading}
          onEdit={(item) => open(item.id)}
          onSubmit={submit}
        />
      )}
    </div>
  );
}

/** The application for whoever is signed in. Starts fresh when the account changes. */
export function ApplicationForm() {
  const session = useSession();
  return session ? <Application key={session.email} email={session.email} /> : null;
}
