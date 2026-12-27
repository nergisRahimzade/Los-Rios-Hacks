# Email setup (BE-8)

Emails go through [Resend](https://resend.com): the sign-up and password codes (sent by Supabase over SMTP, see [auth-setup.md](auth-setup.md)), the confirmation after submitting, and decision emails (BE-11). The code is in `src/lib/email/`.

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
| `EMAIL_FROM` | `Los Rios Hacks <hello@mail.<our domain>>` |

Put them in `.env.local` (test key) and in the host's Preview and Production settings. The Supabase SMTP password (auth-setup.md) is a third key, made the same way.

## 3. Landing in the inbox, not spam

What the code already does:

- Every email has a plain-text copy alongside the HTML.
- Replies go to the team's real inbox (`content/contact.ts`), so it reads as a real team, not a robot.
- One clear link, written out in full: no link shorteners or tracking links.
- Each email goes to the account's own, checked email address.

What to check before launch:

- [ ] Domain shows **Verified** in Resend, and the DMARC record is in place
- [ ] Replace `hello@example.com` in `content/contact.ts` with the team's inbox
- [ ] Submit a test application and confirm the email arrives in the **inbox** (not Promotions or Spam) on Gmail, Outlook and iCloud
- [ ] In Gmail, open the email, choose **Show original**, and check that SPF, DKIM and DMARC all say **PASS**

## The daily limit

Resend's free plan sends **100 emails a day across everything**: codes, confirmations and decisions. In this code:

- Every email we send is written to the `email_log` table first, one row per application and kind. A person is never emailed the same kind twice, even if a send runs again, and the Resend idempotency key stops a second copy if two sends race.
- If Resend refuses (for example `429` when the day's limit is reached), the row keeps `sent_at` empty and the error in `last_error`. The next batch tries it again, 15 minutes or more later.
- **Decision emails (BE-11)** are sent in batches. The first goes out right after decisions are released; then `/api/cron/emails` runs once a day (`vercel.json`). Each batch sends at most `EMAIL_DAILY_LIMIT` − `EMAIL_RESERVE` − emails sent in the last 24 hours, so with the defaults (100 and 30), about 70 a day, leaving room for sign-in codes and confirmations.
- **Set `CRON_SECRET`** in Vercel (any long random text) for the daily job. Vercel Cron only runs on the **production** deployment: on the test site, only the batch right after a release goes out. To send the rest there, run the daily job by hand:

  ```bash
  curl -H "Authorization: Bearer $CRON_SECRET" https://los-rios-hacks-test.vercel.app/api/cron/emails
  ```

To see what's waiting, in the SQL editor:

```sql
select kind, count(*) from public.email_log where sent_at is null group by kind;
```
