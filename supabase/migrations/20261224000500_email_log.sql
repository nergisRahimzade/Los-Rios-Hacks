-- BE-8: one row per email we send, so no one gets the same email twice, even if a send runs again.

create table public.email_log (
  application_id uuid not null references public.applications (id) on delete cascade,
  kind text not null check (kind in ('confirmation', 'accepted', 'waitlisted', 'rejected')),
  to_address text not null,
  created_at timestamptz not null default now(),
  -- Null until Resend accepts the email. A row still null after a failure is sent by a later batch.
  sent_at timestamptz,
  resend_id text,
  last_error text,
  primary key (application_id, kind)
);

comment on table public.email_log is 'Emails sent per application. Only the server reads it, with the secret key.';

alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;

create index email_log_pending on public.email_log (created_at) where sent_at is null;
