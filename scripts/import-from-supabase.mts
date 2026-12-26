#!/usr/bin/env npx tsx
/**
 * One-time copy of users, copy events, components, feedback and MCP keys from
 * Supabase.
 * Reads Supabase, never writes to it. Safe to re-run: existing rows are kept,
 * so a second run picks up only what arrived since the first.
 *
 *   npx tsx scripts/import-from-supabase.mts --branch <neon branch name>
 *
 * --branch must match NEON_BRANCH in .env.local, so an import cannot land on
 * production by accident. Delete this script once production has moved.
 */
import { createRequire } from "node:module";

import { Pool } from "@neondatabase/serverless";

const { loadEnvConfig } = createRequire(import.meta.url)("@next/env") as {
  loadEnvConfig: (dir: string) => void;
};
loadEnvConfig(process.cwd());

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const wanted = process.argv[process.argv.indexOf("--branch") + 1];
const branch = env("NEON_BRANCH");
if (!process.argv.includes("--branch") || wanted !== branch) {
  throw new Error(`Pass --branch ${branch} to confirm where this should go.`);
}

const base = env("NEXT_PUBLIC_SUPABASE_URL");
const key = env("SUPABASE_SERVICE_ROLE_KEY");
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function get<T>(path: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${base}${path}`, { headers });
    if (res.ok) return (await res.json()) as T;
    if (attempt === 4) throw new Error(`Supabase ${res.status} on ${path.split("?")[0]}`);
    await new Promise((done) => setTimeout(done, attempt * 1000));
  }
}

type Row = Record<string, unknown>;
type SupabaseUser = {
  id: string;
  email: string;
  email_confirmed_at?: string | null;
  last_sign_in_at?: string | null;
  created_at: string;
  updated_at?: string | null;
  user_metadata?: Record<string, unknown>;
  identities?: {
    provider: string;
    identity_data?: { sub?: string };
    created_at: string;
    updated_at?: string | null;
  }[];
};

async function table(name: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const page = await get<Row[]>(
      `/rest/v1/${name}?select=*&order=created_at,id&offset=${rows.length}&limit=1000`,
    );
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function users(): Promise<SupabaseUser[]> {
  const ids: string[] = [];
  for (let page = 1; ; page++) {
    const batch = await get<{ users: SupabaseUser[] }>(
      `/auth/v1/admin/users?page=${page}&per_page=1000`,
    );
    ids.push(...batch.users.map((user) => user.id));
    if (batch.users.length < 1000) break;
  }
  // The list endpoint leaves out identities, and the Google account id has to
  // come from there: user_metadata can be edited by the user.
  const full: SupabaseUser[] = [];
  for (let i = 0; i < ids.length; i += 25) {
    full.push(
      ...(await Promise.all(
        ids.slice(i, i + 25).map((id) => get<SupabaseUser>(`/auth/v1/admin/users/${id}`)),
      )),
    );
  }
  return full;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

// Events first: any user they mention is then guaranteed to be in the list.
const events = await table("copy_events");
const feedback = await table("feedback");
const components = await table("components");
const apiKeys = await table("api_keys");
const allUsers = await users();

const active = new Set([...events, ...feedback, ...apiKeys].map((row) => row.user_id));
// Addresses nobody ever confirmed. Importing them would block a later Google
// sign-in with the same email, and they own no data.
const abandoned = allUsers.filter(
  (user) => !user.email_confirmed_at && !user.last_sign_in_at && !active.has(user.id),
);
const kept = allUsers.filter((user) => !abandoned.includes(user));

const userRows = kept.map((user) => ({
  id: user.id,
  name: text(user.user_metadata?.full_name) || text(user.user_metadata?.name),
  email: user.email.toLowerCase(),
  emailVerified: Boolean(user.email_confirmed_at),
  image: text(user.user_metadata?.avatar_url) || text(user.user_metadata?.picture) || null,
  createdAt: user.created_at,
  updatedAt: user.updated_at ?? user.created_at,
  role: "user",
}));
const googleRows = kept.flatMap((user) =>
  (user.identities ?? [])
    .filter((identity) => identity.provider === "google")
    .map((identity) => {
      if (!identity.identity_data?.sub) throw new Error("Google identity without an id");
      return {
        email: user.email.toLowerCase(),
        accountId: identity.identity_data.sub,
        createdAt: identity.created_at,
        updatedAt: identity.updated_at ?? identity.created_at,
      };
    }),
);

const pool = new Pool({ connectionString: env("DATABASE_URL_UNPOOLED") });
const client = await pool.connect();
const count = async (sql: string, values: unknown[] = []) =>
  Number((await client.query(sql, values)).rows[0].n);

try {
  await client.query("begin");
  // These rows are history: the counter is rebuilt below, and the fortnight
  // limit must not reject them.
  await client.query("alter table public.copy_events disable trigger user");
  await client.query("alter table public.feedback disable trigger user");

  await client.query(
    `insert into neon_auth."user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt", role)
     select id, name, email, "emailVerified", image, "createdAt", "updatedAt", role
     from jsonb_to_recordset($1::jsonb) as u(id uuid, name text, email text, "emailVerified" boolean,
       image text, "createdAt" timestamptz, "updatedAt" timestamptz, role text)
     on conflict do nothing`,
    [JSON.stringify(userRows)],
  );
  await client.query(
    `insert into neon_auth.account ("accountId", "providerId", "userId", "createdAt", "updatedAt")
     select a."accountId", 'google', u.id, a."createdAt", a."updatedAt"
     from jsonb_to_recordset($1::jsonb) as a(email text, "accountId" text, "createdAt" timestamptz, "updatedAt" timestamptz)
     join neon_auth."user" u on u.email = a.email
     where not exists (select 1 from neon_auth.account x
       where x."providerId" = 'google' and x."accountId" = a."accountId")`,
    [JSON.stringify(googleRows)],
  );

  // Someone who already signed up on Neon with the same email has a new id
  // there. Point their history at it.
  const { rows: ids } = await client.query(`select id, email from neon_auth."user"`);
  const idByEmail = new Map(ids.map((row) => [row.email as string, row.id as string]));
  const newId = new Map(kept.map((user) => [user.id, idByEmail.get(user.email.toLowerCase())]));
  const remap = (row: Row) => ({
    ...row,
    user_id: row.user_id ? (newId.get(row.user_id as string) ?? null) : null,
  });

  const data: Record<string, Row[]> = {
    components,
    copy_events: events.map(remap),
    feedback: feedback.map(remap),
    api_keys: apiKeys.map(remap),
  };
  for (const [name, rows] of Object.entries(data)) {
    await client.query(
      `insert into public.${name}
       select * from jsonb_populate_recordset(null::public.${name}, $1::jsonb)
       on conflict do nothing`,
      [JSON.stringify(rows)],
    );
  }

  await client.query(
    `insert into public.component_copy_counts (component_slug, copies, last_copied_at)
     select component_slug, count(*), max(created_at) from public.copy_events group by 1
     on conflict (component_slug) do update
       set copies = excluded.copies, last_copied_at = excluded.last_copied_at`,
  );
  await client.query("alter table public.copy_events enable trigger user");
  await client.query("alter table public.feedback enable trigger user");

  // Compare every row, not just totals. Any gap rolls the whole import back.
  const checks: [string, number, number][] = [
    [
      "users",
      userRows.length,
      await count(
        `select count(*) n from jsonb_to_recordset($1::jsonb) as s(email text)
         join neon_auth."user" u on u.email = s.email`,
        [JSON.stringify(userRows)],
      ),
    ],
    [
      "google accounts",
      googleRows.length,
      await count(
        `select count(*) n from jsonb_to_recordset($1::jsonb) as s(email text, "accountId" text)
         join neon_auth."user" u on u.email = s.email
         join neon_auth.account a on a."userId" = u.id
           and a."accountId" = s."accountId" and a."providerId" = 'google'`,
        [JSON.stringify(googleRows)],
      ),
    ],
  ];
  for (const [name, rows] of Object.entries(data)) {
    // Components are edited after the move, and a key can be regenerated or used,
    // so for those only presence is checked.
    const on = name === "api_keys" ? "t.user_id = s.user_id" : "t.id = s.id";
    const same =
      name === "components" || name === "api_keys" ? "" : "and to_jsonb(t) = to_jsonb(s)";
    checks.push([
      name,
      rows.length,
      await count(
        `select count(*) n from jsonb_populate_recordset(null::public.${name}, $1::jsonb) s
         join public.${name} t on ${on} ${same}`,
        [JSON.stringify(rows)],
      ),
    ]);
  }

  let ok = true;
  for (const [name, source, target] of checks) {
    ok &&= source === target;
    console.log(`${source === target ? "ok  " : "FAIL"} ${name}: ${source} in Supabase, ${target} matched in Neon`);
  }
  const keptIds = [...newId].filter(([before, after]) => before === after).length;
  console.log(`     same user id: ${keptIds} of ${kept.length}`);
  console.log(`     skipped, never confirmed and no data: ${abandoned.length}`);
  if (!ok) throw new Error("Rows do not match. Nothing was written.");

  await client.query("commit");
  console.log(`committed to ${branch}`);
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  client.release();
  await pool.end();
}
