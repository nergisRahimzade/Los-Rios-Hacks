-- BE-9: what the admin list reads. BE-10 fills reviews and decisions; BE-11 releases them.

create table public.reviews (
  application_id uuid not null references public.applications (id) on delete cascade,
  -- An admin with reviews can't be deleted, so scores never vanish with an account.
  reviewer_id uuid not null references auth.users (id),
  -- Criterion id to 1-5, as in content/scoring.ts.
  scores jsonb not null check (jsonb_typeof(scores) = 'object'),
  saved_at timestamptz not null default now(),
  -- Scoring again replaces it.
  primary key (application_id, reviewer_id)
);

comment on table public.reviews is 'One per reviewer and application. Only the server reads it, with the secret key.';

create table public.decisions (
  application_id uuid primary key references public.applications (id) on delete cascade,
  decision text not null check (decision in ('accepted', 'waitlisted', 'rejected')),
  decided_by uuid not null references auth.users (id),
  decided_at timestamptz not null default now(),
  -- What the hacker sees. Null until released.
  released_decision text check (released_decision in ('accepted', 'waitlisted', 'rejected')),
  released_at timestamptz,
  constraint released_together check ((released_decision is null) = (released_at is null))
);

comment on table public.decisions is 'Hackers must never read this: it holds decisions before release. Only the server reads it, with the secret key.';

-- No policies: nobody reads or writes these with their own session, not even admins.
alter table public.reviews enable row level security;
alter table public.decisions enable row level security;
revoke all on public.reviews, public.decisions from anon, authenticated;

-- One row per submitted application, with only what the list shows. The other answers, including
-- the sensitive ones (DA-9), stay in the database.
create view public.admin_application_rows
with (security_invoker = true)
as
select
  a.id,
  a.answers ->> 'firstName' as first_name,
  a.answers ->> 'lastName' as last_name,
  a.answers ->> 'email' as email,
  a.answers ->> 'school' as school,
  a.answers ->> 'schoolOther' as school_other,
  a.status,
  a.submitted_at,
  d.decision,
  d.released_decision,
  coalesce(
    (select jsonb_agg(r.scores) from public.reviews as r where r.application_id = a.id),
    '[]'::jsonb
  ) as scores
from public.applications as a
left join public.decisions as d on d.application_id = a.id
where a.status <> 'draft';

revoke all on public.admin_application_rows from public, anon, authenticated;
grant select on public.admin_application_rows to service_role;
