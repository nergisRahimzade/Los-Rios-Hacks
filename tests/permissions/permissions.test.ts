import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { before, test } from "node:test";
import { DENIED, startDatabase } from "./database";

/**
 * BE-14: hackers can't open other hackers' applications, resumes or unreleased decisions, and
 * visitors can't open anything. Runs every migration in a real Postgres, then tries as each role.
 */

let db: Awaited<ReturnType<typeof startDatabase>>;
const ids = {} as Record<"ada" | "bo" | "admin" | "unconfirmed" | "adaApp" | "boApp", string>;
const ada = () => ({ role: "authenticated" as const, id: ids.ada });
const anon = { role: "anon" as const };

/**
 * Functions a signed-in hacker may run with their own session. Every other function in `public`
 * must be refused to them, so the server's secret key is the only way in. `my_released_decision`
 * comes with BE-11 and may not exist yet.
 */
const HACKER_FUNCTIONS = new Set(["is_admin", "save_draft", "my_released_decision"]);

before(async () => {
  db = await startDatabase();
  const q = (sql: string, params: unknown[] = []) => db.db.query<Record<string, string>>(sql, params);
  ids.ada = await db.addUser("ada@example.com");
  ids.bo = await db.addUser("bo@example.com");
  ids.admin = await db.addUser("admin@example.com");
  // An admin's address, signed up with but never confirmed.
  ids.unconfirmed = await db.addUser("organizer@example.com", false);
  await q("insert into admins (email) values ('admin@example.com'), ('organizer@example.com')");

  const app = async (user: string, answers: object) =>
    (await q(
      `insert into applications (user_id, answers, status, submitted_at) values ($1, $2, 'submitted', now()) returning id`,
      [user, JSON.stringify(answers)],
    )).rows[0].id;
  ids.adaApp = await app(ids.ada, { firstName: "Ada" });
  ids.boApp = await app(ids.bo, { firstName: "Bo", dietary: ["vegan"] });

  await q(`insert into resumes (application_id, storage_path, file_name, size) values ($1, $2, 'bo.pdf', 1000)`, [ids.boApp, `${ids.bo}/bo.pdf`]);
  await q(`insert into reviews (application_id, reviewer_id, scores) values ($1, $2, '{"impact": 4}')`, [ids.boApp, ids.admin]);
  await q(`insert into notes (application_id, author_id, text) values ($1, $2, 'Strong project')`, [ids.boApp, ids.admin]);
  // Bo's decision isn't released; Ada's is.
  await q(`insert into decisions (application_id, decision, decided_by) values ($1, 'accepted', $2)`, [ids.boApp, ids.admin]);
  await q(
    `insert into decisions (application_id, decision, decided_by, released_decision, released_at) values ($1, 'rejected', $2, 'rejected', now())`,
    [ids.adaApp, ids.admin],
  );
  await q(`insert into change_history (application_id, actor_id, action, details) values ($1, $2, 'decide', '{}')`, [ids.boApp, ids.admin]);
  await q(`insert into email_log (application_id, kind, to_address) values ($1, 'confirmation', 'bo@example.com')`, [ids.boApp]);
  await q(`select add_role_application('mentor', 'Mo', 'mo@example.com', '', 'https://www.linkedin.com/in/mo', '')`);
});

const publicTables = async () =>
  (await db.db.query<{ name: string; rls: boolean }>(
    `select relname as name, relrowsecurity as rls from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1`,
  )).rows;

/** Rows the caller can read from a table, or "denied". */
async function readable(who: Parameters<typeof db.as>[0], table: string) {
  const code = await db.refusal(who, `select 1 from public."${table}"`);
  if (code === DENIED) return "denied";
  if (code) throw new Error(`${table}: ${code}`);
  return db.as(who, async (tx) => (await tx.query(`select count(*)::int as n from public."${table}"`)).rows[0] as { n: number });
}

test("every table has row level security on", async () => {
  const tables = await publicTables();
  assert.ok(tables.length >= 9);
  assert.deepEqual(tables.filter((t) => !t.rls).map((t) => t.name), []);
});

test("a hacker reads only their own application, and can't change it directly", async () => {
  const rows = await db.as(ada(), async (tx) => (await tx.query<{ id: string }>("select id from applications")).rows);
  assert.deepEqual(rows.map((r) => r.id), [ids.adaApp]);
  const bo = await db.as(ada(), async (tx) => (await tx.query("select * from applications where id = $1", [ids.boApp])).rows);
  assert.deepEqual(bo, [], "Bo's application is invisible, even by id");

  assert.equal(await db.refusal(ada(), `update applications set status = 'in_review' where id = $1`, [ids.adaApp]), DENIED);
  assert.equal(await db.refusal(ada(), `update applications set answers = '{}' where id = $1`, [ids.boApp]), DENIED);
  assert.equal(await db.refusal(ada(), `delete from applications where id = $1`, [ids.boApp]), DENIED);
  assert.equal(await db.refusal(ada(), `insert into applications (user_id) values ($1)`, [ids.bo]), DENIED);
});

test("a hacker can't read or change any other table: resumes, decisions, reviews, notes, emails", async () => {
  for (const { name } of await publicTables()) {
    if (name === "applications") continue;
    const seen = await readable(ada(), name);
    assert.ok(seen === "denied" || seen.n === 0, `${name}: a hacker read ${JSON.stringify(seen)}`);
    assert.equal(await db.refusal(ada(), `delete from public."${name}"`), DENIED, `${name}: delete`);
  }
  // The ones that matter most, by name, so a renamed table can't slip past.
  for (const name of ["resumes", "decisions", "reviews", "notes", "change_history", "email_log", "admins"]) {
    assert.equal(await readable(ada(), name), "denied", name);
  }
  assert.equal(await db.refusal(ada(), `insert into decisions (application_id, decision, decided_by) values ($1, 'accepted', $2)`, [ids.adaApp, ids.ada]), DENIED);
  assert.equal(await db.refusal(ada(), `insert into reviews (application_id, reviewer_id, scores) values ($1, $2, '{}')`, [ids.adaApp, ids.ada]), DENIED);
});

test("visitors without an account can't read any table", async () => {
  for (const { name } of await publicTables()) {
    const seen = await readable(anon, name);
    assert.ok(seen === "denied" || seen.n === 0, `${name}: a visitor read ${JSON.stringify(seen)}`);
  }
});

test("an unreleased decision never reaches the hacker", async () => {
  const bo = { role: "authenticated" as const, id: ids.bo };
  // The application row can't hold a decision at all, and the decisions table is closed.
  const row = await db.as(bo, async (tx) => (await tx.query<{ status: string }>("select status from applications")).rows);
  assert.deepEqual(row, [{ status: "submitted" }]);
  assert.equal(await readable(bo, "decisions"), "denied");
  const { hackerStatus } = await import("@/lib/application/server");
  assert.equal(hackerStatus("in_review", null), "in_review", "no released decision: still in review");
  assert.equal(hackerStatus("submitted", "rejected"), "not_accepted");

  // With BE-11's function, each hacker gets only their own released decision.
  const exists = (await db.db.query("select 1 from pg_proc where proname = 'my_released_decision'")).rows.length > 0;
  if (exists) {
    const mine = (who: { role: "authenticated"; id: string }) =>
      db.as(who, async (tx) => (await tx.query<{ d: string | null }>("select public.my_released_decision() as d")).rows[0].d);
    assert.equal(await mine(bo), null, "Bo's decision isn't released");
    assert.equal(await mine(ada()), "rejected");
  }
});

test("hackers can run only the functions meant for them, and visitors none", async () => {
  const { rows } = await db.db.query<{ name: string; hacker: boolean; visitor: boolean }>(
    `select p.proname as name,
       has_function_privilege('authenticated', p.oid, 'execute') as hacker,
       has_function_privilege('anon', p.oid, 'execute') as visitor
     from pg_proc p where p.pronamespace = 'public'::regnamespace`,
  );
  assert.ok(rows.length >= 9);
  assert.deepEqual(rows.filter((r) => r.hacker && !HACKER_FUNCTIONS.has(r.name)).map((r) => r.name), []);
  assert.deepEqual(rows.filter((r) => r.visitor).map((r) => r.name), []);
  assert.equal(
    await db.refusal(ada(), "select public.admin_application_details($1)", [[ids.boApp]]),
    DENIED,
    "a hacker can't load another application's answers, resume path or notes",
  );
  assert.equal(await db.refusal(ada(), `select public.submit_application($1, '{}', now())`, [ids.boApp]), DENIED);
});

test("save_draft changes only the caller's own draft", async () => {
  await db.db.query("update applications set status = 'draft', submitted_at = null where id = $1", [ids.boApp]);
  await db.db.query("update applications set status = 'draft', submitted_at = null where id = $1", [ids.adaApp]);
  try {
    const result = await db.as(ada(), async (tx) => (await tx.query<{ r: string }>(`select save_draft('{"firstName": "Hacked"}') as r`)).rows[0].r);
    assert.equal(result, "saved");
    const bo = (await db.db.query<{ name: string }>("select answers->>'firstName' as name from applications where id = $1", [ids.boApp])).rows[0];
    assert.equal(bo.name, "Bo");
    assert.equal(await db.refusal(anon, `select save_draft('{}')`), DENIED, "a visitor can't save a draft");
  } finally {
    await db.db.query("update applications set status = 'submitted', submitted_at = now()");
  }
});

test("only a confirmed admin email counts as an admin", async () => {
  const isAdmin = (id: string) =>
    db.as({ role: "authenticated", id }, async (tx) => (await tx.query<{ a: boolean }>("select is_admin() as a")).rows[0].a);
  assert.equal(await isAdmin(ids.ada), false);
  assert.equal(await isAdmin(ids.unconfirmed), false, "signed up with an admin's email, never confirmed");
  assert.equal(await isAdmin(ids.admin), true);
});

test("functions that run with extra rights pin their search path", async () => {
  const { rows } = await db.db.query<{ name: string }>(
    `select proname as name from pg_proc
     where pronamespace = 'public'::regnamespace and prosecdef
       and not coalesce(proconfig @> array['search_path=""'], false)`,
  );
  assert.deepEqual(rows.map((r) => r.name), []);
});

test("resumes stay in a private bucket that only the server opens", async () => {
  const { rows } = await db.db.query<{ public: boolean }>("select public from storage.buckets where id = 'resumes'");
  assert.deepEqual(rows, [{ public: false }]);
  const policies = await db.db.query("select 1 from pg_policies where schemaname = 'storage'");
  assert.equal(policies.rows.length, 0, "no storage policy lets a browser list, read or upload files");
});

/** Every route.ts under a folder. */
const routes = (folder: string): string[] =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? routes(path) : name === "route.ts" ? [path] : [];
  });

test("every admin route checks the admin role, and hacker routes check the session", () => {
  const api = join(process.cwd(), "src", "app", "api");
  const admin = routes(join(api, "admin"));
  assert.ok(admin.length >= 5);
  for (const file of admin) {
    const code = readFileSync(file, "utf8");
    const handlers = code.match(/export async function (GET|POST|PUT|PATCH|DELETE)/g) ?? [];
    const checks = code.match(/await requireAdmin\(\)/g) ?? [];
    assert.ok(handlers.length > 0 && checks.length >= handlers.length, `${file}: every handler calls requireAdmin`);
  }
  for (const file of [...routes(join(api, "application")), ...routes(join(api, "resume"))]) {
    const code = readFileSync(file, "utf8");
    const handlers = code.match(/export async function (GET|POST|PUT|PATCH|DELETE)/g) ?? [];
    const checks = code.match(/await requireUser\(\)/g) ?? [];
    assert.ok(checks.length >= handlers.length, `${file}: every handler calls requireUser`);
  }
});
