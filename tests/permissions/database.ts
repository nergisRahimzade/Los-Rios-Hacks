import { PGlite, type Transaction } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * A real Postgres (PGlite, in memory) with every migration in supabase/migrations, for the
 * permission tests (BE-14). The few Supabase pieces the migrations need are copied here: the
 * anon, authenticated and service_role roles with Supabase's default grants, auth.users,
 * auth.uid() and storage.buckets. Roles, grants and row level security are Postgres's own, so a
 * policy or grant that's wrong here is wrong on Supabase too.
 */

const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create schema storage;
  grant usage on schema public to anon, authenticated, service_role;
  -- Like Supabase: new tables and functions in public are open to every role until a migration
  -- revokes them, so a forgotten revoke shows up in these tests.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    email_confirmed_at timestamptz,
    instance_id uuid, aud text, role text, encrypted_password text,
    raw_app_meta_data jsonb, raw_user_meta_data jsonb,
    created_at timestamptz default now(), updated_at timestamptz default now()
  );
  -- Supabase's own definition: the signed-in user's id from the request's token.
  create function auth.uid() returns uuid language sql stable as $$
    select coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    )::uuid
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  create table storage.buckets (
    id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
`;

export type Who = { role: "anon" } | { role: "authenticated"; id: string } | { role: "service_role" };

export async function startDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE);
  const folder = join(process.cwd(), "supabase", "migrations");
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(folder, file), "utf8"));
  }

  /** Runs as that caller, like a request through Supabase's API, then rolls back. */
  async function as<T>(who: Who, run: (tx: Transaction) => Promise<T>): Promise<T> {
    let result: T;
    try {
      await db.transaction(async (tx) => {
        const claims = who.role === "authenticated" ? { sub: who.id, role: "authenticated" } : { role: who.role };
        await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
        await tx.exec(`set local role ${who.role}`);
        result = await run(tx);
        throw ROLLBACK;
      });
    } catch (error) {
      if (error !== ROLLBACK) throw error;
    }
    return result!;
  }

  /** The error Postgres gives, or null when the statement worked. */
  async function refusal(who: Who, sql: string, params: unknown[] = []) {
    try {
      await as(who, (tx) => tx.query(sql, params));
      return null;
    } catch (error) {
      return (error as { code?: string }).code ?? String(error);
    }
  }

  async function addUser(email: string, confirmed = true) {
    const { rows } = await db.query<{ id: string }>(
      "insert into auth.users (email, email_confirmed_at) values ($1, $2) returning id",
      [email, confirmed ? new Date().toISOString() : null],
    );
    return rows[0].id;
  }

  return { db, as, refusal, addUser };
}

const ROLLBACK = Symbol("rollback");

/** Postgres error codes the tests expect. */
export const DENIED = "42501";
