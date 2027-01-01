-- BE-7: store resumes. PDF only, up to 5 MB, private, opened through links that expire.

-- The private bucket. Storage itself refuses files over 5 MB or not declared as PDFs; the server
-- also reads each file's first bytes, since anyone can rename a file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf']);

-- No policies on storage.objects for this bucket: no hacker or visitor can list, read, upload or
-- delete resume files with their own session. The server does it with the secret key after checking
-- who is asking, and hands out short-lived links: a signed upload for the hacker's own new file, and
-- a 10-minute download link for their own (or, for admins, any) resume.

create table public.resumes (
  -- One resume per application. Deleting the application deletes this row.
  application_id uuid primary key references public.applications (id) on delete cascade,
  -- In the resumes bucket: {user_id}/{random id}.pdf
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) <= 255),
  size integer not null check (size > 0 and size <= 5242880),
  uploaded_at timestamptz not null default now()
);

comment on table public.resumes is 'The current resume of each application. Only the server reads it, with the secret key.';

alter table public.resumes enable row level security;
revoke all on public.resumes from anon, authenticated;
