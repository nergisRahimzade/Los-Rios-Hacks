import { afterEach, beforeEach, mock } from "node:test";

type LogRow = { application_id: string; kind: string; to_address: string; sent_at: string | null; last_error?: string | null };

/** Stands in for Resend and for the `email_log` table, so tests send nothing and need no database. */
export const fake = {
  emails: [] as { to: string[]; reply_to: string; text: string; html: string; key: string | null }[],
  rows: [] as LogRow[],
  resendStatus: 200,
  /** How many of the next `email_log` updates fail. */
  failingUpdates: 0,
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function fakeFetch(input: string | URL | Request, init?: RequestInit) {
  const request = new Request(input, init);
  const url = new URL(request.url);

  if (url.hostname === "api.resend.com") {
    if (fake.resendStatus !== 200) {
      return json({ name: "daily_quota_exceeded", message: "Limit reached", statusCode: fake.resendStatus }, fake.resendStatus);
    }
    fake.emails.push({ ...(await request.json()), key: request.headers.get("Idempotency-Key") });
    return json({ id: `email-${fake.emails.length}` });
  }

  if (url.pathname !== "/rest/v1/email_log") throw new Error(`Unexpected request: ${request.url}`);
  const find = () =>
    fake.rows.find(
      (row) =>
        `eq.${row.application_id}` === url.searchParams.get("application_id") &&
        `eq.${row.kind}` === url.searchParams.get("kind"),
    );
  if (request.method === "POST") {
    const row = (await request.json()) as LogRow;
    const exists = fake.rows.some((r) => r.application_id === row.application_id && r.kind === row.kind);
    if (!exists) fake.rows.push({ ...row, sent_at: null });
    return new Response(null, { status: 201 });
  }
  if (request.method === "PATCH") {
    if (fake.failingUpdates > 0) {
      fake.failingUpdates -= 1;
      return json({ message: "database is busy" }, 400);
    }
    Object.assign(find() ?? {}, await request.json());
    return new Response(null, { status: 204 });
  }
  return json(find());
}

const settings = {
  NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publishable",
  SUPABASE_SECRET_KEY: "secret",
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "Los Rios Hacks <hello@mail.test>",
  EMAIL_REPLY_TO: "team@mail.test",
  EMAIL_MODE: "live",
  EMAIL_TEST_RECIPIENTS: "",
  NEXT_PUBLIC_SITE_URL: "https://hacks.test/",
  VERCEL_ENV: "",
};

// Set before the tests import anything: the Supabase address is read once, on import.
Object.assign(process.env, settings);

/** Call at the top of a test file. */
export function installFakes() {
  beforeEach(() => {
    Object.assign(process.env, settings);
    Object.assign(fake, { emails: [], rows: [], resendStatus: 200, failingUpdates: 0 });
    mock.method(globalThis, "fetch", fakeFetch);
    mock.method(console, "info", () => {});
    mock.method(console, "error", () => {});
  });
  afterEach(() => mock.restoreAll());
}
