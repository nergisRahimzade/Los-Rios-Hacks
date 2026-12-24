"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { AnswerSummary } from "@/components/apply/answer-summary";
import { LoadState } from "@/components/apply/load-state";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ExternalLink } from "@/components/ui/external-link";
import { StatusBadge } from "@/components/ui/status-badge";
import { scoreLabel } from "@/lib/admin/score";
import type { Decision, DetailPage, ListQuery } from "@/lib/admin/types";
import { dateTimeLabel } from "@/lib/sacramento-time";
import { PreviewNotice } from "./admin-panel";
import { readQuery, withQuery, writeQuery } from "./list-query";
import { DecisionPanel } from "./decision-panel";
import { Notes } from "./notes";
import { Reviews } from "./reviews";
import { ScoreForm, type Scores } from "./score-form";
import { useApplicationReview } from "./use-application-review";

const linkStyle = "inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 hover:decoration-4";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t-2 border-night/20 pt-5">
      <h2 className="mb-3 font-display text-xl font-black">{title}</h2>
      {children}
    </section>
  );
}

type ReviewProps = {
  page: DetailPage;
  /** The list's search, filters and sorting, which the links carry along. */
  query: ListQuery;
  onSaveScores: (scores: Scores) => Promise<void>;
  onAddNote: (text: string) => Promise<void>;
  onDecide: (decision: Decision | null) => Promise<void>;
};

function Review({ page, query, onSaveScores, onAddNote, onDecide }: ReviewProps) {
  const { application, previousId, nextId, position, total } = page;
  const saved = application.reviews.find((review) => review.isYou)?.scores;
  /** Your scores since the last save. */
  const [changed, setChanged] = useState<Scores>();
  const [note, setNote] = useState("");
  const [leavingTo, setLeavingTo] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const listHref = withQuery("/admin", query);
  const isUnsaved = changed !== undefined || note.trim() !== "";

  // "Next" is gone once it's pressed. Start at the new applicant's name, not the top of the page.
  useEffect(() => {
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!isUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isUnsaved]);

  function handleLeave(event: MouseEvent<HTMLAnchorElement>, href: string) {
    const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (!isUnsaved || opensElsewhere) return;
    event.preventDefault();
    setLeavingTo(href);
  }

  function leave() {
    if (!leavingTo) return;
    setChanged(undefined);
    setNote("");
    setLeavingTo(undefined);
    router.push(leavingTo);
  }

  const neighbor = (label: string, id: string | null) => {
    if (!id) {
      return (
        <Button variant="secondary" disabled>
          {label}
        </Button>
      );
    }
    const href = withQuery(`/admin/applications/${id}`, query);
    return (
      <ButtonLink href={href} variant="secondary" onClick={(event) => handleLeave(event, href)}>
        {label}
      </ButtonLink>
    );
  };

  return (
    <>
      <nav aria-label="Applications" className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link
          href={listHref}
          onClick={(event) => handleLeave(event, listHref)}
          className={`${linkStyle} mr-auto`}
        >
          Back to the list
        </Link>
        <p>
          {position} of {total}
        </p>
        {neighbor("Previous", previousId)}
        {neighbor("Next", nextId)}
      </nav>
      <PreviewNotice>
        this person is made up. Your scores, notes and decisions are saved only in
        this browser.
      </PreviewNotice>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-display text-3xl font-black wrap-anywhere outline-none"
        >
          {application.name}
        </h1>
        <StatusBadge status={application.status} />
      </div>
      <p className="mt-1">
        Submitted {dateTimeLabel(application.submittedAt)}. Average score:{" "}
        <strong>{scoreLabel(application.score)}</strong>
      </p>

      <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <Section title="Resume">
            {application.resumeUrl ? (
              <ExternalLink href={application.resumeUrl} className={linkStyle}>
                Open resume
              </ExternalLink>
            ) : (
              <p>No resume.</p>
            )}
          </Section>
          <AnswerSummary answers={application.answers} forReview />
          <p className="mt-8 border-t-2 border-night/20 pt-5 text-base">
            Demographics, dietary, accessibility and emergency contact answers are hidden while
            applications are scored.
          </p>
        </div>
        <div className="flex flex-col gap-8">
          <Section title="Your scores">
            <ScoreForm
              scores={changed ?? saved ?? {}}
              onChange={setChanged}
              onSave={async () => {
                if (changed) await onSaveScores(changed);
                // Keep anything picked while the save was on its way.
                setChanged((current) => (current === changed ? undefined : current));
              }}
            />
          </Section>
          <Section title="All scores">
            <Reviews reviews={application.reviews} />
          </Section>
          <Section title="Decision">
            <DecisionPanel application={application} onDecide={onDecide} />
          </Section>
          <Section title="Notes">
            <Notes
              notes={application.notes}
              draft={note}
              onDraftChange={setNote}
              onAdd={onAddNote}
            />
          </Section>
        </div>
      </div>

      <Dialog
        open={leavingTo !== undefined}
        onClose={() => setLeavingTo(undefined)}
        title="Leave without saving?"
        actions={
          <>
            <Button onClick={() => setLeavingTo(undefined)}>Keep reviewing</Button>
            <Button variant="secondary" onClick={leave}>
              Leave without saving
            </Button>
          </>
        }
      >
        <p>Your scores or note for {application.name} haven’t been saved.</p>
      </Dialog>
    </>
  );
}

/** One application, for an admin to read, score and comment on. */
export function ApplicationReview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const query = readQuery(new URLSearchParams(useSearchParams()));
  const { page, failed, retry, saveScores, addNote, decide } = useApplicationReview(id, writeQuery(query));

  if (page === null) {
    return (
      <>
        <h1 className="font-display text-3xl font-black">Application not found</h1>
        <Link href={withQuery("/admin", query)} className={linkStyle}>
          Back to the list
        </Link>
      </>
    );
  }
  if (!page) return <LoadState failed={failed} onRetry={retry} />;
  return (
    <Review
      page={page}
      query={query}
      onSaveScores={saveScores}
      onAddNote={addNote}
      onDecide={decide}
    />
  );
}
