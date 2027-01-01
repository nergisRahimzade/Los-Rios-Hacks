# Launch checklist (BE-15)

Everything to set up and check before the real site opens. Work top to bottom, and tick each box in a copy of this file or the team's tracker. `<production project ref>` is the production Supabase project's ID (Project Settings > General); it isn't written in this repo.

## 1. Production Supabase project

- [ ] Apply every migration:

  ```bash
  npx supabase link --project-ref <production project ref>
  npx supabase db push --dry-run   # lists what it will run
  npx supabase db push
  ```

  Then link back to the test project, so later pushes don't land on production by mistake.
- [ ] **Authentication > URL Configuration**: Site URL `https://losrioshacks.com`, and redirect URL `https://losrioshacks.com/**`. Don't add preview or localhost addresses here.
- [ ] **Authentication > Sign In / Providers**: email sign-up on, "Confirm email" on, 6-digit codes, 10-minute expiry. Google set up with production's own OAuth client ([auth-setup.md](auth-setup.md)).
- [ ] **Authentication > Emails**: custom SMTP through Resend, and the code templates from [auth-setup.md](auth-setup.md).
- [ ] **Authentication > Rate Limits**: the numbers in [request-limits.md](request-limits.md).
- [ ] **Storage**: the `resumes` bucket exists and is **private**.
- [ ] Add the organizers as admins (SQL editor), lowercase emails:

  ```sql
  insert into public.admins (email) values ('name@example.com');
  ```

- [ ] **No fake data**: run the DA-12 check. The fake applications from `supabase/seed` must never be loaded here.

## 2. Vercel

- [ ] Create the `production` branch from `main` once the first release is ready, and set it as the production branch (**Settings > Git**). From then on, launching a change means merging `main` into `production`.
- [ ] **Settings > Environment Variables**, for **Production** only, with production's values: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (Sensitive), `NEXT_PUBLIC_SITE_URL=https://losrioshacks.com`, `RESEND_API_KEY` (Sensitive), `EMAIL_FROM`, `CRON_SECRET` (Sensitive), `ALERT_WEBHOOK_URL`.
- [ ] **Don't set** `NEXT_PUBLIC_APPLICATIONS_OPEN` or `NEXT_PUBLIC_APPLICATIONS_CLOSE` on production. The real dates live in `content/event.ts`.
- [ ] **Settings > Cron Jobs**: `/api/cron/emails` is listed after the first production deploy (it comes from `vercel.json`, BE-11). Cron jobs only run on production.

## 3. Domain

- [ ] **Settings > Domains**: add `losrioshacks.com` and `www.losrioshacks.com`, with `www` redirecting to the main address.
- [ ] At the domain's DNS host, add the records Vercel shows. Keep Resend's SPF, DKIM and DMARC records ([email-setup.md](email-setup.md)) as they are.
- [ ] Wait until Vercel shows both as **Valid**, with a certificate, and `http://` redirects to `https://`.

## 4. Dates and content

- [ ] Set `applicationsOpen` and `applicationsClose` in `content/event.ts` (like `"2027-03-27"`, Sacramento time; the last day is open until midnight). The site, the form and the submit check all read them.
- [ ] Every content file in [home-content.md](home-content.md) is final (DA-6), and the privacy notice is approved (DA-10).

## 5. Error alerts and monitoring

- [ ] Make a webhook in the organizers' Discord (channel settings > Integrations > Webhooks) or Slack (an incoming webhook), and set it as `ALERT_WEBHOOK_URL`. Each server error then posts where it broke and its message, at most once per 10 minutes for each place. It never includes who it was or what they sent.
- [ ] Test it: in **Vercel > Settings > Environment Variables**, set a wrong `SUPABASE_SECRET_KEY` on a **preview** deploy only, open the admin page, and check the alert arrives. Then put the right key back.
- [ ] Add `https://losrioshacks.com/api/health` to a free uptime monitor (for example UptimeRobot or Better Stack), checking every 5 minutes and emailing the organizers. It answers 503 when Supabase, the database or email isn't working.
- [ ] Vercel keeps the server logs under **Logs**, for a limited time on the free plan. Look there first when an alert comes in.

## 6. Backups

Check these steps against Supabase's backup docs on the day, since plans and commands change.

- [ ] **Database > Backups**: note what the plan keeps (how many days, and whether you can restore it yourself). Write it here: ______
- [ ] Whatever the plan keeps, take your own copy before opening, then weekly while applications are open, and after decisions are released:

  ```bash
  npx supabase db dump --db-url "<production connection string>" -f schema.sql
  npx supabase db dump --db-url "<production connection string>" --data-only -f data.sql
  npx supabase db dump --db-url "<production connection string>" --data-only --schema auth -f accounts.sql
  ```

  The connection string is under **Connect**. It holds the database password, so never commit it or paste it in chat. These files hold applicants' personal data: keep them in the organizers' shared drive only, and delete them with the rest of the data (DA-10).
- [ ] Resumes are files in Storage, not in the database dump. If they need a copy, download the `resumes` bucket too.
- [ ] **Restore a backup once, before launch**, so you know it works. Make a new, empty Supabase project (not Test or production), then:

  ```bash
  psql "<new project connection string>" -f schema.sql
  psql "<new project connection string>" -f accounts.sql
  psql "<new project connection string>" -f data.sql
  ```

  Check the number of applications matches production (`select status, count(*) from applications group by status;`), then **delete the new project**. Write the date it was tested: ______

## 7. Last checks, on the live site

- [ ] `/api/health` answers 200, with `"environment": "production"` and the commit you expect.
- [ ] Sign up with a real address. The code arrives in the inbox, not spam. Sign in with Google too.
- [ ] Fill in and submit a whole application with a resume. The confirmation email arrives.
- [ ] Sign in as an admin. The application shows, the resume opens, and Download list works.
- [ ] Sign in as a hacker. `/admin` says the page is for organizers.
- [ ] Delete the test account and application (Authentication > Users), so only real applications remain.
