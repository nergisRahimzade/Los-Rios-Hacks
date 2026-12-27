-- DA-12: removes every fake account from DA-7, with everything attached to it: applications,
-- scores, notes, decisions, history and email log are all deleted with the account. Run it in the
-- SQL editor before launch, and check that both counts it shows are 0.

begin;

-- Applicants first. Their applications take the fake reviewers' scores and notes with them, so
-- nothing still points at the reviewers when they go next.
delete from auth.users
where raw_user_meta_data ->> 'fake' = 'DA-7'
  and id::text not like '0da70009-%';

delete from auth.users where raw_user_meta_data ->> 'fake' = 'DA-7';

commit;

select
  (select count(*) from auth.users where raw_user_meta_data ->> 'fake' = 'DA-7') as fake_accounts_left,
  (select count(*) from public.applications where id::text like '0da70002-%') as fake_applications_left;
