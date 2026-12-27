-- Mentor, judge and sponsor applications from the home page and the Sponsor us page. No account is
-- needed, so the server saves them with the secret key after checking them.

create table public.role_applications (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('mentor', 'judge', 'sponsor')),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (email = lower(email) and char_length(email) between 3 and 254),
  -- Sponsors only.
  company text check (char_length(company) between 1 and 200),
  message text not null default '' check (char_length(message) <= 1000),
  sent_at timestamptz not null default now(),
  constraint company_only_for_sponsors check ((role = 'sponsor') = (company is not null))
);

create index role_applications_by_role on public.role_applications (role, sent_at desc);
comment on table public.role_applications is 'Mentor, judge and sponsor applications. Only the server reads it, with the secret key.';

-- No policies: no visitor, hacker or admin session can read or write it directly.
alter table public.role_applications enable row level security;
revoke all on public.role_applications from anon, authenticated;

-- How many times one email can apply for one role in a day. Stops someone filling the table with
-- one address; request limits by device are BE-13.
create function public.add_role_application(
  new_role text,
  new_name text,
  new_email text,
  new_company text,
  new_message text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- One at a time per address, so two quick sends can't both slip under the limit.
  perform pg_advisory_xact_lock(hashtext(new_role || ' ' || new_email));
  if (
    select count(*) from public.role_applications
    where role = new_role and email = new_email and sent_at > now() - interval '1 day'
  ) >= 3 then
    return false;
  end if;

  insert into public.role_applications (role, name, email, company, message)
  values (new_role, new_name, new_email, nullif(new_company, ''), new_message);
  return true;
end;
$$;

-- Every application for one role, newest first. One JSON value rather than rows, because the API
-- cuts row lists off at 1000 without saying so.
create function public.admin_role_applications(target_role text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', id, 'role', role, 'name', name, 'email', email,
        'company', coalesce(company, ''), 'message', message, 'sentAt', sent_at
      )
      order by sent_at desc, id
    ),
    '[]'::jsonb
  )
  from public.role_applications
  where role = target_role;
$$;

-- Only the server calls these, with the secret key. The admin one only after requireAdmin.
revoke execute on function
  public.add_role_application(text, text, text, text, text),
  public.admin_role_applications(text)
from public, anon, authenticated;
grant execute on function
  public.add_role_application(text, text, text, text, text),
  public.admin_role_applications(text)
to service_role;
