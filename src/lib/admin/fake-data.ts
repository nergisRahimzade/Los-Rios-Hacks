import { isDecision } from "./decision";
import { sampleApplications, sampleDrafts } from "./sample-applications";

/**
 * DA-7: the sample applications as database rows, for the test project. scripts/fake-applications.ts
 * writes them to supabase/seed/fake-applications.sql. Kept apart from the script so tests can check
 * the rows without writing a file.
 */

/** Every fake id starts with 0da7, so they're easy to spot. */
export const fakeId = (kind: number, index: number) =>
  `0da7000${kind}-0000-4000-8000-${String(index).padStart(12, "0")}`;

export const FAKE_MARK = "DA-7";

const reviewers = [
  { id: fakeId(9, 1), email: "reviewer-a@example.com", name: "Sample reviewer A" },
  { id: fakeId(9, 2), email: "reviewer-b@example.com", name: "Sample reviewer B" },
];
const reviewerId = (name: string) => reviewers.find((reviewer) => reviewer.name === name)!.id;

export function buildFakeData() {
  const accounts = [
    ...reviewers.map(({ id, email }) => ({ id, email, at: "2027-01-01T00:00:00.000Z" })),
    ...sampleApplications.map((sample, index) => ({
      id: fakeId(1, index + 1),
      email: sample.email,
      at: sample.submittedAt,
    })),
    ...Array.from({ length: sampleDrafts }, (_, index) => ({
      id: fakeId(1, 101 + index),
      email: `draft${index + 1}@example.com`,
      at: "2027-02-01T00:00:00.000Z",
    })),
  ];

  let decided = 0;
  const applications = [
    ...sampleApplications.map((sample, index) => {
      const decision = isDecision(sample.status) ? sample.status : null;
      // About a third of the decisions are already released, so hackers' views cover every status.
      const released = decision !== null && decided++ % 3 === 0;
      return {
        id: fakeId(2, index + 1),
        user_id: fakeId(1, index + 1),
        answers: sample.answers,
        status: sample.status === "submitted" ? "submitted" : "in_review",
        submitted_at: sample.submittedAt as string | null,
        reviews: sample.reviews.map((review) => ({
          reviewer_id: reviewerId(review.reviewer),
          scores: review.scores,
          saved_at: review.savedAt,
        })),
        notes: sample.notes.map((note) => ({
          author_id: reviewerId(note.author),
          text: note.text,
          written_at: note.writtenAt,
        })),
        decision: decision && {
          decision,
          decided_by: reviewerId(sample.decided!.by),
          decided_at: sample.decided!.at,
          released,
        },
      };
    }),
    // Drafts at different stages, including one that's only just been started.
    ...Array.from({ length: sampleDrafts }, (_, index) => ({
      id: fakeId(2, 101 + index),
      user_id: fakeId(1, 101 + index),
      answers: (index === 0
        ? {}
        : { firstName: `Draft${index}`, email: `draft${index + 1}@example.com` }) as Record<string, string>,
      status: "draft",
      submitted_at: null,
      reviews: [],
      notes: [],
      decision: null,
    })),
  ];

  return { accounts, applications };
}

export type FakeData = ReturnType<typeof buildFakeData>;

const json = (value: unknown) => {
  const text = JSON.stringify(value);
  if (text.includes("$fake$")) throw new Error("The data can't contain $fake$.");
  return `$fake$${text}$fake$::jsonb`;
};

export function toSeedSql({ accounts, applications }: FakeData) {
  return `-- DA-7: ${applications.filter((a) => a.status !== "draft").length} fake submitted applications and ${applications.filter((a) => a.status === "draft").length} drafts, for the TEST project only.
-- Made by \`npm run seed:build\` (scripts/fake-applications.ts). Don't edit it by hand.
--
-- Covers every status (draft, submitted, in review, accepted, waitlisted, rejected), decisions both
-- released and not, answers near the 900-character limit, and applications with every optional
-- question left blank. Safe to run twice. supabase/seed/remove-fake-applications.sql removes them.

begin;

insert into auth.users (
  id, instance_id, aud, role, email, email_confirmed_at, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
select
  x.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', x.email, x.at, '',
  '{"provider": "email", "providers": ["email"]}', '{"fake": "${FAKE_MARK}"}', x.at, x.at
from jsonb_to_recordset(${json(accounts)}) as x(id uuid, email text, at timestamptz)
on conflict (id) do nothing;

create temporary table fake_applications on commit drop as
select * from jsonb_to_recordset(${json(applications)}) as x(
  id uuid, user_id uuid, answers jsonb, status text, submitted_at timestamptz,
  reviews jsonb, notes jsonb, decision jsonb
);

insert into public.applications (id, user_id, answers, status, created_at, updated_at, submitted_at)
select id, user_id, answers, status, coalesce(submitted_at, now()), coalesce(submitted_at, now()), submitted_at
from fake_applications
on conflict (user_id) do nothing;

insert into public.reviews (application_id, reviewer_id, scores, saved_at)
select f.id, (r ->> 'reviewer_id')::uuid, r -> 'scores', (r ->> 'saved_at')::timestamptz
from fake_applications as f, jsonb_array_elements(f.reviews) as r
on conflict do nothing;

insert into public.notes (application_id, author_id, text, written_at)
select f.id, (n ->> 'author_id')::uuid, n ->> 'text', (n ->> 'written_at')::timestamptz
from fake_applications as f, jsonb_array_elements(f.notes) as n
where not exists (select 1 from public.notes as old where old.application_id = f.id);

insert into public.decisions (
  application_id, decision, decided_by, decided_at, released_decision, released_at
)
select
  f.id, f.decision ->> 'decision', (f.decision ->> 'decided_by')::uuid,
  (f.decision ->> 'decided_at')::timestamptz,
  case when (f.decision ->> 'released')::boolean then f.decision ->> 'decision' end,
  case when (f.decision ->> 'released')::boolean
    then (f.decision ->> 'decided_at')::timestamptz + interval '1 day' end
from fake_applications as f
where jsonb_typeof(f.decision) = 'object'
on conflict (application_id) do nothing;

commit;
`;
}
