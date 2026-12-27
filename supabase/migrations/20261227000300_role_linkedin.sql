-- Mentors and judges now give their LinkedIn. Applications sent before this have none, so the
-- column can be empty; the API requires it from new mentor and judge applications.

alter table public.role_applications
  add column linkedin text check (linkedin ~ '^https://' and char_length(linkedin) <= 300),
  add constraint linkedin_not_for_sponsors check (role <> 'sponsor' or linkedin is null);

drop function public.add_role_application(text, text, text, text, text);

create function public.add_role_application(
  new_role text,
  new_name text,
  new_email text,
  new_company text,
  new_linkedin text,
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

  insert into public.role_applications (role, name, email, company, linkedin, message)
  values (new_role, new_name, new_email, nullif(new_company, ''), nullif(new_linkedin, ''), new_message);
  return true;
end;
$$;

create or replace function public.admin_role_applications(target_role text)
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
        'company', coalesce(company, ''), 'linkedin', coalesce(linkedin, ''),
        'message', message, 'sentAt', sent_at
      )
      order by sent_at desc, id
    ),
    '[]'::jsonb
  )
  from public.role_applications
  where role = target_role;
$$;

-- Only the server calls it, with the secret key.
revoke execute on function public.add_role_application(text, text, text, text, text, text)
from public, anon, authenticated;
grant execute on function public.add_role_application(text, text, text, text, text, text)
to service_role;
