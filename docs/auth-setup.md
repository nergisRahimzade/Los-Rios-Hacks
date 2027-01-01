# Sign-in setup (BE-3)

What to set in each Supabase project (test and production) so sign-in works. The code is in `src/lib/auth/`. Repeat these steps for both projects.

## How sign-in works

| Way in | What happens |
|---|---|
| Email and password | Supabase emails a 6-digit code. Entering it checks the email and signs the hacker in. They can't sign in before that |
| Google | Google has already checked the email, so there's no code. Google sends the hacker back to `/auth/callback`, which signs them in |
| Forgot password | Supabase emails a 6-digit code. Entering it with a new password signs the hacker in |

**One account per email.** Supabase links sign-in methods that share a checked email address to one account:

- Signed up with a password, then uses Google with the same email: same account.
- Signed up with Google, then tries to sign up with a password: told the email has an account, and can reset the password to add one. Same account.

## 1. Auth settings

**Authentication > Sign In / Providers > Email**

- Enable email provider: on
- Confirm email: on
- Minimum password length: 8
- Email OTP length: 6
- Email OTP expiration: 600 seconds

**Authentication > URL Configuration**

- Site URL: the environment's address (test: `https://los-rios-hacks-test.vercel.app`; production: the live domain)
- Redirect URLs: add `<that address>/**` (test: `https://los-rios-hacks-test.vercel.app/**`), and `http://localhost:3000/**` in the test project only. Optionally, in the test project, also `https://*-<vercel team>.vercel.app/**` so every PR preview can use Google sign-in

  End them with `/**`, not `/auth/callback`. Supabase compares the whole return address, including `?next=/hacker-portal`, and an address that doesn't match sends the hacker to the Site URL instead, not signed in. Always test from the fixed address, not a per-deploy one, which isn't on the list.

  **Signed in but on the wrong site**, with `?code=` in the address? The Site URL still names an old address, and the one you started from isn't on the list. Fix both here: no code change can, because Supabase picks the address.

## 2. Email templates

**Authentication > Emails > Templates.** The emails show a code, not a link, because the screens ask for a code.

| Template | Subject | Body |
|---|---|---|
| Confirm signup | Your Los Rios Hacks code | Paste `supabase/templates/confirmation.html` |
| Reset password | Reset your Los Rios Hacks password | Paste `supabase/templates/recovery.html` |

## 3. Send through Resend

Supabase's own email service only sends to team members, so codes go through Resend. The sending domain must be verified in Resend first (BE-8).

**Authentication > Emails > SMTP Settings**

| Field | Value |
|---|---|
| Enable custom SMTP | on |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | A Resend API key with "Sending access" only. Make one per project |
| Sender email | The address on the verified domain, like `hello@<our domain>` |
| Sender name | Los Rios Hacks |

**Resend's free plan sends 100 emails a day in total**, and these codes count toward it alongside confirmation and decision emails (BE-8, BE-11). Under **Authentication > Rate Limits**, set the numbers in [request-limits.md](request-limits.md) (30 emails an hour), to leave room for those.

## 4. Google

1. In Google Cloud Console, make an OAuth client: **APIs & Services > Credentials > Create credentials > OAuth client ID**, type **Web application**.
2. Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback` (shown in Supabase under **Authentication > Sign In / Providers > Google**).
3. On the OAuth consent screen, set the app name to Los Rios Hacks and publish it, or only listed test users can sign in.
4. In Supabase, turn on **Google** and paste the client ID and secret.

## Checking it

On the test environment:

- [ ] Sign up with a new email, receive the code, enter it, and land on `/hacker-portal`
- [ ] Sign out, sign in with the password
- [ ] Sign in with an unchecked email: a new code is sent
- [ ] Forgot password: receive the code, set a new password, and land signed in
- [ ] Continue with Google with an address that has no account: land on `/hacker-portal` without a code
- [ ] Continue with Google with the address from the first step: it's the same account (one row under **Authentication > Users**)
