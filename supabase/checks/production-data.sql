-- DA-12: check the production data. Read-only: it changes nothing, so it's safe to run any time.
-- Paste it into the production project's SQL editor and run it. Every row should say OK; a row
-- that says CHECK needs a look (docs/production-data-check.md says what to do for each).

with
fake_accounts as (
  select count(*) as n from auth.users
  where raw_user_meta_data ? 'fake' or email ilike '%@example.com' or email ilike '%@example.org'
     or email ilike '%@seed' or email ilike '%@test.com'
),
fake_applications as (
  select count(*) as n from public.applications where id::text like '0da7%'
),
fake_role_applications as (
  select count(*) as n from public.role_applications
  where email ilike '%@example.com' or email ilike '%@example.org' or name ilike 'test %' or name ilike '% test'
),
reviews_by_non_admins as (
  select count(*) as n from public.reviews r join auth.users u on u.id = r.reviewer_id
  where not exists (select 1 from public.admins a where a.email = lower(u.email))
),
admins_without_account as (
  select count(*) as n from public.admins a
  where not exists (select 1 from auth.users u where lower(u.email) = a.email and u.email_confirmed_at is not null)
),
submitted_missing_basics as (
  select count(*) as n from public.applications
  where status <> 'draft'
    and (coalesce(answers->>'firstName', '') = '' or coalesce(answers->>'email', '') = '' or coalesce(answers->>'school', '') = '')
),
duplicate_emails as (
  select count(*) as n from (
    select lower(answers->>'email') from public.applications
    where status <> 'draft' and coalesce(answers->>'email', '') <> ''
    group by 1 having count(*) > 1
  ) as d
),
resumes_without_file as (
  select count(*) as n from public.resumes r
  where not exists (select 1 from storage.objects o where o.bucket_id = 'resumes' and o.name = r.storage_path)
),
emails_failing as (
  select count(*) as n from public.email_log where sent_at is null and last_error is not null
),
released_without_decision as (
  select count(*) as n from public.decisions where released_decision is distinct from decision and released_at is not null
)
select check_name, found, case when found = 0 then 'OK' else 'CHECK' end as result, what_it_means
from (
  values
    ('1. Fake or test accounts', (select n from fake_accounts), 'Accounts marked fake (DA-7), or with @example.com, @example.org, @seed or @test.com addresses'),
    ('2. Fake applications', (select n from fake_applications), 'Applications with the fake data''s ids (starting 0da7)'),
    ('3. Test mentor, judge or sponsor forms', (select n from fake_role_applications), 'Role applications from example addresses or named "Test"'),
    ('4. Scores from non-admins', (select n from reviews_by_non_admins), 'Reviews by someone not on the admin list, like the fake reviewers'),
    ('5. Admins who can''t sign in yet', (select n from admins_without_account), 'Admin emails with no confirmed account. Fine before they first sign in'),
    ('6. Submitted without basics', (select n from submitted_missing_basics), 'Submitted applications missing a first name, email or school'),
    ('7. Same email on two applications', (select n from duplicate_emails), 'Two accounts sent applications with the same contact email'),
    ('8. Resumes with no file', (select n from resumes_without_file), 'A resume row whose PDF is missing from storage'),
    ('9. Emails that failed', (select n from emails_failing), 'Emails waiting to be sent again after an error'),
    ('10. Released decisions changed since', (select n from released_without_decision), 'Decisions changed after release, which the next release sends again')
) as checks(check_name, found, what_it_means);
