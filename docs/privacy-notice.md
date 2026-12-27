# Privacy notice (DA-10)

**Status: draft, waiting for organizer approval.** The notice hackers read is `content/privacy.ts`, shown at `/privacy`, and linked from the application's "I have read the privacy notice" checkbox. Change the wording in that file.

## What it promises

| Promise | Where the code keeps it |
|---|---|
| Only organizers see applications | Row level security and admin checks, tested in `tests/permissions` (BE-14) |
| Reviewers don't see demographics, dietary or accessibility needs, or emergency contacts while scoring | `sensitive: true` questions in `src/lib/validation/application-questions.ts` (DA-9) |
| Reports use totals only, with no names | The CSV totals (DA-11). The row export leaves out demographics |
| Not shared with sponsors | Nothing sends data to sponsors. Keep it that way, or change the notice first |
| **Everything is deleted by October 31, 2027** | The steps below |
| Only sign-in cookies, no tracking | The site has no analytics. Adding any means changing the notice first |
| A hashed IP address is kept for up to a day | Request limits (BE-13) |

## Deleting everything by October 31, 2027

Put this in the team calendar now, for **October 2027**, with a named organizer responsible.

1. Export any totals the team wants to keep (Download totals on `/admin`). They name no one.
2. In production's SQL editor, delete every account. Applications, resumes' rows, reviews, notes, decisions and emails go with them:

   ```sql
   delete from auth.users;
   delete from public.role_applications;
   select count(*) from public.applications;  -- 0
   ```

3. **Storage > resumes**: select all files and delete them.
4. Delete every copy: backups from the launch checklist (BE-15), CSV downloads in the shared drive and on laptops, and email attachments.
5. Remove the admins list if the next year's team is different: `delete from public.admins;`
6. Write the date it was done here: ______

Someone who asks to be deleted sooner: find their account under **Authentication > Users** and delete it. That removes their application and everything attached. Then delete their resume file in **Storage > resumes** (the folder named with their user ID), and reply to confirm.

## Questions for organizers

1. **Resumes for sponsors:** many hackathons share resumes with sponsors for recruiting. The draft says we don't. If we should, the form needs a separate, optional checkbox for it, and the notice must say so.
2. **MLH:** if the event joins Major League Hacking, MLH requires its own privacy and code of conduct checkboxes, and applicants' details are shared with MLH (see DA-1).
3. **Photos at the event:** add a line if photos will be taken and posted.
4. **The college:** does Los Rios need its own wording or a link to the district's privacy policy?
5. Is October 31, 2027 still right, given when the event's reports are due?
