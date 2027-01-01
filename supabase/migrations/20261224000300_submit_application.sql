-- BE-6: submit an application.
--
-- Only the server can call this, with the secret key, after it has checked every answer, eligibility
-- and the dates (POST /api/application/submit). Hackers can't call it, or they could submit answers
-- that skipped those checks.

-- Locks the draft with the checked answers. `seen_updated_at` is when the draft the server checked
-- was last saved: if the hacker saved again since (in another tab), nothing changes and this returns
-- null, so the server checks the newer answers instead of overwriting them.
-- Returns the submission time, or null when nothing changed.
create function public.submit_application(
  target_user_id uuid,
  checked_answers jsonb,
  seen_updated_at timestamptz
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  result timestamptz;
begin
  update public.applications
  set answers = checked_answers, status = 'submitted', submitted_at = now(), updated_at = now()
  where user_id = target_user_id
    and status = 'draft'
    and updated_at = seen_updated_at
  returning submitted_at into result;

  return result;
end;
$$;

revoke execute on function public.submit_application(uuid, jsonb, timestamptz)
  from public, anon, authenticated;
grant execute on function public.submit_application(uuid, jsonb, timestamptz) to service_role;
