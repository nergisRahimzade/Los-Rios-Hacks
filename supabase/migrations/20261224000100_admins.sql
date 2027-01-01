-- BE-4: hacker and admin roles.
-- Admins come from this approved list. Everyone else who signs in is a hacker.

create table public.admins (
  email text primary key check (email = lower(email)),
  added_at timestamptz not null default now()
);

comment on table public.admins is
  'Approved admins, by email in lower case. Add one in the SQL editor: insert into public.admins (email) values (''name@example.com'');';

-- Row level security with no policies: nobody using the public or a session key can read or change
-- the list. Only is_admin() below, and the server's secret key, can see it.
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- Whether the signed-in user is an approved admin. The email must be checked (confirmed), so no one
-- can claim an admin's address by signing up with it and never entering the code.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users as u
    join public.admins as a on a.email = lower(u.email)
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
