-- BE-5: one application per account, saved as a draft until it's submitted (BE-6).

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  -- Unique: each account has exactly one application. Deleting the account deletes it.
  user_id uuid not null unique references auth.users (id) on delete cascade,
  -- Question id to answer, as in `Answers` (src/lib/validation/application.ts).
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  -- Decisions are kept apart (week 2), so a hacker reading this row can't see one early.
  status text not null default 'draft' check (status in ('draft', 'submitted', 'in_review')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  constraint submitted_at_matches_status check ((status = 'draft') = (submitted_at is null))
);

comment on table public.applications is 'One per account. Hackers read their own row; they change it only through save_draft and submit_application.';

-- Hackers can read their own row and nothing else. They can't write to the table at all: changes go
-- through the functions below, which only touch the caller's own draft.
alter table public.applications enable row level security;
revoke all on public.applications from anon, authenticated;
grant select on public.applications to authenticated;

create policy "Hackers read their own application"
  on public.applications for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Saves the answers that changed into the caller's draft, creating it on the first save. Answers not
-- named are kept, so two open tabs don't undo each other's work. An empty answer ("" or []) removes
-- the question. Returns 'saved', or 'locked' when the application was already submitted.
create function public.save_draft(changes jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if jsonb_typeof(changes) is distinct from 'object' then
    raise exception 'changes must be an object' using errcode = '22023';
  end if;
  -- Hackers can call this directly with their session, skipping the API's shape check, so the size
  -- limit lives here too. A full application is well under 50 kB.
  if octet_length(changes::text) > 100000 then
    raise exception 'changes are too large' using errcode = '22023';
  end if;

  insert into public.applications (user_id) values (me) on conflict (user_id) do nothing;

  update public.applications
  set
    answers = (
      select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
      from jsonb_each(answers || changes)
      where value not in ('""'::jsonb, '[]'::jsonb)
    ),
    updated_at = now()
  where user_id = me and status = 'draft';

  if found and (select octet_length(answers::text) from public.applications where user_id = me) > 200000 then
    raise exception 'the application is too large' using errcode = '22023';
  end if;

  return case when found then 'saved' else 'locked' end;
end;
$$;

revoke execute on function public.save_draft(jsonb) from public, anon;
grant execute on function public.save_draft(jsonb) to authenticated;
