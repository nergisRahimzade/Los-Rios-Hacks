# Checking the production data (DA-12)

`supabase/checks/production-data.sql` looks for fake or broken data in production. It's **read-only**: it changes nothing, so it's safe to run at any time.

## When to run it
- Before applications open, as part of [launch-checklist.md](launch-checklist.md).
- Once a week while applications are open.
- Right before releasing decisions, and before exporting the final CSV.

## How
1. Open the **production** project in Supabase (check the name at the top), then **SQL editor**.
2. Paste the whole file and run it.
3. You get 10 rows. Each says **OK** or **CHECK**.

## What to do when a row says CHECK

| Check | What to do |
|---|---|
| 1. Fake or test accounts | The test data (DA-7) or a teammate's test account got into production. Run `supabase/seed/remove-fake-applications.sql` (from DA-7) to remove the fake data. Delete test accounts under **Authentication > Users**. Only remove `@example.com`-style accounts you're sure aren't real |
| 2. Fake applications | Same as 1. The removal script deletes them along with their accounts |
| 3. Test mentor, judge or sponsor forms | Look at them on `/admin`, then delete the test ones in the SQL editor: `delete from public.role_applications where email like '%@example.com';` |
| 4. Scores from non-admins | Usually the fake reviewers from DA-7, removed by the same script. If it's a real organizer, add them to `admins` |
| 5. Admins who can't sign in yet | Fine until they sign in for the first time. Check the email is spelled right |
| 6. Submitted without basics | Shouldn't happen, since the server checks every answer before submitting. Look at the application on `/admin`, and tell the backend team |
| 7. Same email on two applications | Someone made two accounts. Find both on `/admin` by searching the email, and decide which counts before scoring |
| 8. Resumes with no file | The upload broke halfway. The applicant should upload again: email them |
| 9. Emails that failed | They're retried automatically by the next batch (BE-11). If the number keeps growing, check Resend's dashboard |
| 10. Released decisions changed since | Someone changed a decision after release. The next release shows the new one and emails them again. Make sure it was meant |

**Never load `supabase/seed/fake-applications.sql` into production.** It's only for the test project.

## Tested
The check was run on a database built from every migration. Clean data gave 10 OK rows, and planting one problem for each check made every row say CHECK.
