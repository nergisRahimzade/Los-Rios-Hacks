# Email setup (BE-8)

Emails go through [Resend](https://resend.com): the sign-up and password codes (sent by Supabase over SMTP, see [auth-setup.md](auth-setup.md)), the confirmation after submitting, and decision emails (BE-11). The code is in `src/lib/email/`. The wording is in `content/portal.ts`, and the next steps for accepted hackers are in `content/emails.ts`.

## 1. Verify our domain (day 2)

Resend only sends from a domain whose DNS proves we own it. DNS changes can take up to a day to spread, which is why this happens on day 2.

1. In Resend, open **Domains > Add domain**. Use a subdomain such as `mail.<our domain>`, so sending problems never affect the main domain.
2. Resend lists DNS records. Add every one at the domain's DNS provider:

   | Record | Type | What it does |
   |---|---|---|
   | `resend._domainkey.mail` | TXT | **DKIM**: signs each email, so inboxes can tell it's really from us |
   | `send.mail` | MX | Where bounce reports go |
   | `send.mail` | TXT (`v=spf1 include:amazonses.com ~all`) | **SPF**: names Resend as allowed to send for us |

3. Add a **DMARC** record too. Resend doesn't require it, but Gmail and Yahoo expect it from senders:

   | Record | Type | Value |
   |---|---|---|
   | `_dmarc.mail` | TXT | `v=DMARC1; p=none; rua=mailto:<team inbox>` |

4. Click **Verify** in Resend and wait until the domain shows **Verified**.

## 2. Keys and settings

Make two API keys in Resend (**API Keys > Create**), both with **Sending access** only, limited to our domain: one for the test environment, one for production. Never reuse a key between them.

| Variable | Value |
|---|---|
| `RESEND_API_KEY` | That environment's key. Server only |
| `EMAIL_FROM` | `Los Rios Hacks <hello@mail.<our domain>>`. The domain must match the verified one exactly, subdomain included |
| `EMAIL_REPLY_TO` | The team's inbox. Can stay empty once `content/contact.ts` has it |
| `NEXT_PUBLIC_SITE_URL` | That environment's address. Links in emails start with it |
| `EMAIL_TEST_RECIPIENTS` | Your own addresses, separated by commas (see below). Not needed in production |
| `EMAIL_MODE` | Leave it out |

If one of the first four is missing, nothing is sent and the error names it, in the server log and in `email_log.last_error`.

Put them in `.env.local` (test key) and in the host's Preview and Production settings. The Supabase SMTP password (auth-setup.md) is a third key, made the same way.

### Test mode

Only Vercel's **production** deploy emails everyone. Laptops and preview deploys, including the test environment, email only the addresses in `EMAIL_TEST_RECIPIENTS` and skip the rest, so fake applications never reach real people. Skipped emails leave no row in `email_log`. On another host, set `EMAIL_MODE=live` in production.

This covers the emails our code sends. Codes from Supabase go to whoever signs up.

### Without a domain yet

Set `EMAIL_FROM="Los Rios Hacks <onboarding@resend.dev>"`. Resend then delivers only to the address of your own Resend account, so put that one in `EMAIL_TEST_RECIPIENTS`. It's enough to check how emails look, but not whether they reach the inbox: that depends on our own domain.

## 3. Landing in the inbox, not spam

What the code already does:

- Every email has a plain-text copy alongside the HTML.
- Replies go to the team's real inbox (`content/contact.ts`), so it reads as a real team, not a robot.
- One clear link, written out in full: no link shorteners or tracking links.
- Each email goes to the account's own, checked email address.

### Send yourself samples

```bash
npm run email:test                 # print all four emails, or send them to the first EMAIL_TEST_RECIPIENTS address
npm run email:test -- accepted     # just one: confirmation, accepted, waitlisted or rejected
npm run email:test -- all you@example.com   # to another address on the list
```

It runs only on your machine, and each email counts toward the 100 a day.

### What to check before launch

- [ ] Domain shows **Verified** in Resend, and the DMARC record is in place
- [ ] Replace `hello@example.com` in `content/contact.ts` with the team's inbox
- [ ] Send all four samples to a Gmail, an Outlook and an iCloud address: each lands in the **inbox**, not Promotions or Spam
- [ ] Open them on a phone, in the Gmail, Outlook and Apple Mail apps: the text is readable without zooming, and the button opens `/portal`
- [ ] In Gmail on a computer, **Show original** has both a `text/plain` and a `text/html` part, and the plain one reads well
- [ ] Reply to one: it reaches the team's inbox
- [ ] Submit a test application on a phone and receive the confirmation
- [ ] Fill in the TODOs in `content/emails.ts`, and have the organizers approve the wording in `content/portal.ts`
- [ ] In Gmail, open the email, choose **Show original**, and check that SPF, DKIM and DMARC all say **PASS**

## The daily limit

Resend's free plan sends **100 emails a day across everything**: codes, confirmations and decisions. In this code:

- Every email we send is written to the `email_log` table first, one row per application and kind. A person is never emailed the same kind twice, even if a send runs again, and the Resend idempotency key stops a second copy if two sends race.
- If Resend refuses (for example `429` when the day's limit is reached), the row keeps `sent_at` empty and the error in `last_error`. BE-11's next batch tries it again.

### For BE-11: sending a batch

```ts
const { today, waiting } = planDecisionBatch(released, await loadSendHistory());
for (const hacker of today) await sendDecisionEmail(hacker);
```

- `released` comes from the `decisions` table, in a fixed order, each with `applicationId`, `to`, `firstName` and `decision`. Don't build it from waiting `email_log` rows: the decision may have changed since.
- `planDecisionBatch` skips anyone already emailed a decision, whichever it was. `email_log` alone wouldn't: its key is (application, kind), so it allows `accepted` and `waitlisted` for the same person.
- It keeps 40 emails a day free (`DAILY_RESERVE`) for codes, which `email_log` can't see, and for new confirmations. That leaves up to 60 decisions a day, so 150 decisions take 3 days.
- Run one batch at a time. Two at once could each fill the day's room.
- Resend allows only a few requests a second, so send one after another, as above. Stop at the first `"failed"` and leave the rest for the next run.
- Moving someone off the waitlist later is a second decision email on purpose, so it needs its own call to `sendDecisionEmail`, outside the batch.
- Failed confirmations also wait in `email_log`, and nothing retries them yet. BE-11's daily run is the place: call `sendApplicationConfirmationEmail` again for those rows.

To see what's waiting, in the SQL editor:

```sql
select kind, count(*) from public.email_log where sent_at is null group by kind;
```
