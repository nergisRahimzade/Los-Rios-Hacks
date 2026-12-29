"use client";

import { useCallback, useState, type ReactNode } from "react";
import { statusMessages } from "../../../content/portal";
import { LoadState } from "@/components/apply/load-state";
import { PeriodMessage, periodTitles } from "@/components/apply/period-message";
import { ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { applications } from "@/lib/application";
import { applicationDates } from "@/lib/application/dates";
import { usePeriod } from "@/lib/application/use-period";
import type { SavedApplication } from "@/lib/application/types";
import { useSession } from "@/lib/auth";
import { dateLabel, dateTimeLabel, daysBetween } from "@/lib/sacramento-time";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useLatest } from "@/lib/use-latest";
import { useOnShow } from "@/lib/use-on-show";
import { useToday } from "@/lib/use-today";
import { finishedSteps, isStarted, type Answers } from "@/lib/validation/application";
import { steps } from "@/lib/validation/application-questions";
import { PreviewPicker, type PreviewView } from "./preview-picker";
import { StatusTracker } from "./status-tracker";

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2 className="mt-3 font-display text-3xl">{title}</h2>
      <div className="mt-2 flex flex-col gap-3">{children}</div>
    </>
  );
}

/** How long is left to submit. The closing day itself still counts. */
function Deadline() {
  const date = useToday();
  const { close: applicationsClose } = applicationDates;
  if (!applicationsClose || !date) return <p>We’ll post the deadline soon.</p>;

  const days = daysBetween(date, applicationsClose);
  const left =
    days === 0 ? "Today is the last day" : days === 1 ? "1 day left" : `${days} days left`;
  return (
    <p>
      <strong>{left}</strong> to submit. Applications close at the end of{" "}
      {dateLabel(applicationsClose)}, Sacramento time.
    </p>
  );
}

function DraftMessage({ answers }: { answers: Answers }) {
  const started = steps.some((step) => isStarted(step, answers));
  const done = finishedSteps(answers).length;

  return (
    <Message title={started ? "Finish your application" : "Start your application"}>
      <p>
        {started
          ? `You’ve finished ${done} of ${steps.length} steps. Your answers are saved, but we can’t see them until you submit.`
          : `It has ${steps.length} short steps, and your answers save as you go.`}
      </p>
      <Deadline />
      <ButtonLink href="/apply" className="mt-2 self-start">
        {started ? "Continue" : "Start"}
      </ButtonLink>
    </Message>
  );
}

function Portal({ email }: { email: string }) {
  const [application, setApplication] = useState<SavedApplication>();
  const [failed, setFailed] = useState(false);
  const [preview, setPreview] = useState<PreviewView>();
  const currentPeriod = usePeriod();
  const begin = useLatest();

  const load = useCallback(async () => {
    const isLatest = begin();
    const saved = await applications.load(email).catch(() => undefined);
    if (!isLatest()) return;
    if (saved) setApplication(saved);
    setFailed(!saved);
  }, [begin, email]);

  useOnShow(load);

  if (!application || !currentPeriod) return <LoadState failed={failed} onRetry={load} />;

  const { status, period } = preview ?? { status: application.status, period: currentPeriod };

  return (
    <div className="text-lg">
      {/* For trying each status on the mock. With real data the portal shows only the real one. */}
      {!isSupabaseConfigured && <PreviewPicker onPick={setPreview} />}
      <div aria-live="polite">
        {status === "draft" && period !== "open" ? (
          <Message title={periodTitles[period]}>
            <PeriodMessage period={period} />
            {period === "closed" && <p>You didn’t submit an application, so there’s no status to show.</p>}
          </Message>
        ) : (
          <>
            {/* The falcon, the cougar and the hawk */}
            {status === "accepted" && (
              <div aria-hidden="true" className="party">
                <i />
                <i />
                <i />
              </div>
            )}
            <StatusTracker status={status} />
            <div className="mt-8">
              <StatusBadge status={status} />
              {status === "draft" ? (
                <DraftMessage answers={application.answers} />
              ) : (
                <Message title={statusMessages[status].title}>
                  <p>{statusMessages[status].text}</p>
                  {application.submittedAt && (
                    <>
                      <p>You submitted on {dateTimeLabel(application.submittedAt)}.</p>
                      <ButtonLink href="/apply" variant="secondary" className="mt-2 self-start">
                        See my answers
                      </ButtonLink>
                    </>
                  )}
                </Message>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** The signed-in hacker's status and what to do next. */
export function HackerPortal() {
  const session = useSession();
  return session ? <Portal key={session.email} email={session.email} /> : null;
}
