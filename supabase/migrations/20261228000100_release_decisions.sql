-- BE-11: release decisions. Hackers see nothing until release, then every decision appears at the
-- same moment. Decision emails are queued in email_log and go out in daily batches that keep all
-- email under Resend's daily limit. Each person gets each email once, even if release runs twice.

-- When a batch took a waiting email. Another batch skips it for 15 minutes, so two batches running
-- at once can't both send it.
alter table public.email_log add column claimed_at timestamptz;

-- How many times Resend refused this email itself (a bad address, for example), and when we stopped
-- trying (after 3, in src/lib/email/send-once.ts). A given-up email no longer takes a place in each
-- day's batch. To try one again: set gave_up_at to null and refusals to 0.
alter table public.email_log
  add column refusals integer not null default 0,
  add column gave_up_at timestamptz;

-- Every unreleased decision, as the same text the admin list hashes (unreleasedVersion in
-- src/lib/admin/list.ts, then shorten in src/lib/admin/server.ts). "C" ordering matches JavaScript's
-- sort for these strings.
create function public.unreleased_version()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select encode(
    sha256(convert_to(coalesce(
      string_agg(d.application_id::text || ' ' || d.decision, ',' order by d.application_id::text || ' ' || d.decision collate "C"),
      ''
    ), 'UTF8')),
    'hex'
  )
  from public.decisions as d
  where d.released_decision is distinct from d.decision;
$$;

-- Releases every unreleased decision at once, if they are still exactly the ones the admin
-- confirmed (`seen_version`). Returns how many were released, or null when a decision changed in
-- the meantime, in which case nothing changes.
create function public.release_decisions(actor uuid, seen_version text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  released integer;
begin
  -- No decision can change between the check and the release. Reading stays possible.
  lock table public.decisions in exclusive mode;

  if public.unreleased_version() is distinct from seen_version then
    return null;
  end if;

  insert into public.change_history (application_id, actor_id, action, details)
  select application_id, actor, 'release', jsonb_build_object('from', released_decision, 'to', decision)
  from public.decisions
  where released_decision is distinct from decision;

  -- One statement, one moment: every hacker's portal changes together.
  update public.decisions
  set released_decision = decision, released_at = now()
  where released_decision is distinct from decision;
  get diagnostics released = row_count;

  -- Queue each email once. A decision changed after it was released queues the new one; an email
  -- of a kind already sent is never sent again.
  insert into public.email_log (application_id, kind, to_address)
  select d.application_id, d.decision, lower(u.email)
  from public.decisions as d
  join public.applications as a on a.id = d.application_id
  join auth.users as u on u.id = a.user_id
  where d.released_at = now() and u.email is not null
  on conflict (application_id, kind) do nothing;

  return released;
end;
$$;

-- Takes the next waiting emails that fit today's budget, and marks them taken. All email counts:
-- `daily_limit` is Resend's limit, and `reserve` is kept free for sign-in codes and confirmations,
-- which can't wait. "Today" is the UTC day, which is how Resend counts its limit, so a release late
-- in the day doesn't use up the next day's budget. A decision email that's no longer the released
-- decision is skipped, and so is one we gave up on.
create function public.claim_email_batch(daily_limit integer, reserve integer)
returns table (application_id uuid, kind text, to_address text, first_name text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  used integer;
  budget integer;
begin
  -- One batch at a time, so two can't both spend the same budget.
  perform pg_advisory_xact_lock(hashtext('claim_email_batch'));

  select count(*) into used
  from public.email_log as e
  where e.sent_at >= date_trunc('day', now(), 'UTC')
     or (e.sent_at is null and e.claimed_at > now() - interval '15 minutes');
  budget := greatest(0, daily_limit - reserve - used);

  return query
  with next_up as (
    select e.application_id, e.kind
    from public.email_log as e
    left join public.decisions as d on d.application_id = e.application_id
    where e.sent_at is null
      and e.gave_up_at is null
      and (e.claimed_at is null or e.claimed_at < now() - interval '15 minutes')
      and (e.kind = 'confirmation' or e.kind = d.released_decision)
    -- Confirmations first, then the oldest.
    order by e.kind <> 'confirmation', e.created_at
    limit budget
    for update of e skip locked
  ),
  taken as (
    update public.email_log as e
    set claimed_at = now()
    from next_up
    where e.application_id = next_up.application_id and e.kind = next_up.kind
    returning e.application_id, e.kind, e.to_address
  )
  select t.application_id, t.kind, t.to_address, coalesce(a.answers ->> 'firstName', '')
  from taken as t
  join public.applications as a on a.id = t.application_id;
end;
$$;

-- How many decision emails are still waiting, for the admin page. Given-up ones aren't waiting.
create function public.waiting_decision_emails()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.email_log as e
  join public.decisions as d on d.application_id = e.application_id
  where e.sent_at is null and e.gave_up_at is null and e.kind = d.released_decision;
$$;

-- The hacker's own released decision, or null. Runs as the hacker: auth.uid() picks the row, so no
-- one can ask about anyone else, and an unreleased decision is never returned.
create function public.my_released_decision()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select d.released_decision
  from public.decisions as d
  join public.applications as a on a.id = d.application_id
  where a.user_id = auth.uid();
$$;

revoke execute on function
  public.unreleased_version(),
  public.release_decisions(uuid, text),
  public.claim_email_batch(integer, integer),
  public.waiting_decision_emails(),
  public.my_released_decision()
from public, anon, authenticated;

grant execute on function
  public.unreleased_version(),
  public.release_decisions(uuid, text),
  public.claim_email_batch(integer, integer),
  public.waiting_decision_emails()
to service_role;

grant execute on function public.my_released_decision() to authenticated;
