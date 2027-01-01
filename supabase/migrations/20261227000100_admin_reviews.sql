-- BE-10: save scores, notes and decisions. Every change also writes who made it and when to
-- change_history, in the same transaction, so there's never one without the other.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid not null references auth.users (id),
  text text not null check (char_length(text) between 1 and 1000),
  written_at timestamptz not null default now()
);

create index notes_application on public.notes (application_id, written_at);
comment on table public.notes is 'Admins'' notes on applications. Only the server reads it, with the secret key.';

create table public.change_history (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications (id) on delete cascade,
  actor_id uuid not null references auth.users (id),
  -- BE-11 adds 'release'.
  action text not null check (action in ('score', 'status', 'note', 'decide', 'release')),
  -- What changed, as { from, to }. A note keeps its id.
  details jsonb not null,
  at timestamptz not null default now()
);

create index change_history_application on public.change_history (application_id, at);
comment on table public.change_history is 'Every admin change, with who and when. Only the functions below add to it.';

-- No policies: nobody reads or writes these with their own session, not even admins.
alter table public.notes enable row level security;
alter table public.change_history enable row level security;
revoke all on public.notes, public.change_history from anon, authenticated;
-- History can be added to and read, but not rewritten, even with the secret key.
revoke update, delete, truncate on public.change_history from service_role;

-- What the review page shows for these applications: the list's row plus everything about it. Drafts
-- and unknown ids are left out. The answers are all of them: the server removes the sensitive ones
-- (reviewAnswers) before sending any.
create function public.admin_application_details(target_ids uuid[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(
    to_jsonb(listed) || jsonb_build_object(
      'answers', a.answers,
      'resume_path', (select storage_path from public.resumes where application_id = a.id),
      'reviews', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'reviewer_id', r.reviewer_id, 'reviewer', u.email, 'scores', r.scores, 'saved_at', r.saved_at
          ) order by r.saved_at, r.reviewer_id
        )
        from public.reviews as r join auth.users as u on u.id = r.reviewer_id
        where r.application_id = a.id
      ), '[]'::jsonb),
      'notes', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'author_id', n.author_id, 'author', u.email, 'text', n.text, 'written_at', n.written_at
          ) order by n.written_at, n.id
        )
        from public.notes as n join auth.users as u on u.id = n.author_id
        where n.application_id = a.id
      ), '[]'::jsonb),
      'decided', (
        select jsonb_build_object('by_id', d.decided_by, 'by', u.email, 'at', d.decided_at)
        from public.decisions as d join auth.users as u on u.id = d.decided_by
        where d.application_id = a.id
      )
    )
  ), '[]'::jsonb)
  from public.admin_application_rows as listed
  join public.applications as a on a.id = listed.id
  where a.id = any (target_ids);
$$;

-- Saves one admin's scores, replacing their earlier ones. The first score moves the application from
-- Submitted to In review. False when there's no such submitted application.
create function public.save_review(target_id uuid, actor uuid, new_scores jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_status text;
  old_scores jsonb;
begin
  -- Locks the row, so changes to one application happen one after another.
  select status into old_status from public.applications
  where id = target_id and status <> 'draft' for update;
  if not found then return false; end if;

  select scores into old_scores from public.reviews
  where application_id = target_id and reviewer_id = actor;

  insert into public.reviews (application_id, reviewer_id, scores)
  values (target_id, actor, new_scores)
  on conflict (application_id, reviewer_id)
  do update set scores = excluded.scores, saved_at = now();

  insert into public.change_history (application_id, actor_id, action, details)
  values (target_id, actor, 'score', jsonb_build_object('from', old_scores, 'to', new_scores));

  if old_status = 'submitted' then
    update public.applications set status = 'in_review' where id = target_id;
    insert into public.change_history (application_id, actor_id, action, details)
    values (target_id, actor, 'status', '{"from": "submitted", "to": "in_review"}');
  end if;
  return true;
end;
$$;

-- False when there's no such submitted application.
create function public.add_note(target_id uuid, actor uuid, note_text text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  note_id uuid;
begin
  perform 1 from public.applications where id = target_id and status <> 'draft' for update;
  if not found then return false; end if;

  insert into public.notes (application_id, author_id, text)
  values (target_id, actor, note_text) returning id into note_id;

  insert into public.change_history (application_id, actor_id, action, details)
  values (target_id, actor, 'note', jsonb_build_object('note_id', note_id));
  return true;
end;
$$;

-- Decides on all of these applications, or on none. A null decision takes one back, except from
-- applications with a released one, which the hacker has already seen. Hackers can't see any of
-- this until release (BE-11): at most, their status becomes "In review". Returns the ids it
-- changed, or null when any of them isn't a submitted application.
create function public.decide_applications(target_ids uuid[], actor uuid, new_decision text)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  target record;
  old_status text;
  new_status text;
  changed uuid[] := '{}';
begin
  -- Locks them in one order, so two admins deciding on the same people can't block each other.
  perform 1 from public.applications
  where id = any (target_ids) and status <> 'draft' order by id for update;
  if (select count(*) from public.applications where id = any (target_ids) and status <> 'draft')
    <> (select count(distinct id) from unnest(target_ids) as id)
  then
    return null;
  end if;

  for target in
    select a.id, a.status, d.decision, d.released_decision
    from public.applications as a
    left join public.decisions as d on d.application_id = a.id
    where a.id = any (target_ids)
      and d.decision is distinct from new_decision
      and (new_decision is not null or d.released_decision is null)
    order by a.id
  loop
    if new_decision is null then
      delete from public.decisions where application_id = target.id;
    else
      insert into public.decisions (application_id, decision, decided_by)
      values (target.id, new_decision, actor)
      on conflict (application_id) do update
      set decision = excluded.decision, decided_by = excluded.decided_by, decided_at = now();
    end if;

    insert into public.change_history (application_id, actor_id, action, details)
    values (target.id, actor, 'decide', jsonb_build_object('from', target.decision, 'to', new_decision));

    -- Someone who is decided on is in review, scored or not. Taking the decision back undoes that.
    old_status := target.status;
    new_status := case
      when new_decision is not null
        or exists (select 1 from public.reviews where application_id = target.id) then 'in_review'
      else 'submitted'
    end;
    if new_status <> old_status then
      update public.applications set status = new_status where id = target.id;
      insert into public.change_history (application_id, actor_id, action, details)
      values (target.id, actor, 'status', jsonb_build_object('from', old_status, 'to', new_status));
    end if;

    changed := changed || target.id;
  end loop;
  return changed;
end;
$$;

-- Only the server calls these, with the secret key, after requireAdmin (src/lib/auth/server.ts). It
-- passes the signed-in admin as `actor`, never anything from the request.
revoke execute on function
  public.admin_application_details(uuid[]),
  public.save_review(uuid, uuid, jsonb),
  public.add_note(uuid, uuid, text),
  public.decide_applications(uuid[], uuid, text)
from public, anon, authenticated;
grant execute on function
  public.admin_application_details(uuid[]),
  public.save_review(uuid, uuid, jsonb),
  public.add_note(uuid, uuid, text),
  public.decide_applications(uuid[], uuid, text)
to service_role;
