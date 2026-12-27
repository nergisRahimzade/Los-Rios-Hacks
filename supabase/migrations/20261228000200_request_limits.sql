-- BE-13: request limits. Counted in the database, so every server instance shares the same count.

create table public.request_counts (
  limit_name text not null,
  -- A user id, or a hash of the IP address. Never the address itself.
  who text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (limit_name, who, window_start)
);

-- No policies, and no table rights for browsers: only take_request, run with the secret key,
-- reads or writes it.
alter table public.request_counts enable row level security;
revoke all on public.request_counts from anon, authenticated;

-- Counts one request. True while it's within max_hits for this window of per_seconds.
create function public.take_request(limit_name text, who text, max_hits integer, per_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  started timestamptz := to_timestamp(floor(extract(epoch from now()) / per_seconds) * per_seconds);
  used integer;
begin
  insert into public.request_counts as c (limit_name, who, window_start)
  values (take_request.limit_name, take_request.who, started)
  on conflict on constraint request_counts_pkey do update set hits = c.hits + 1
  returning c.hits into used;

  -- About once in 100 requests, clear windows older than a day, so the table stays small.
  if random() < 0.01 then
    delete from public.request_counts as c where c.window_start < now() - interval '1 day';
  end if;

  return used <= max_hits;
end;
$$;

revoke execute on function public.take_request(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_request(text, text, integer, integer) to service_role;
