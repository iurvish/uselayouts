#!/usr/bin/env npx tsx
/**
 * Apply db/migrations/*.sql, in name order, to the branch in .env.local.
 * Each file runs once, in its own transaction.
 *
 *   npm run db:migrate
 */
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

import { Pool } from "@neondatabase/serverless";

const { loadEnvConfig } = createRequire(import.meta.url)("@next/env") as {
  loadEnvConfig: (dir: string) => void;
};
loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Run `neon env pull`.");

const dir = resolve(process.cwd(), "db/migrations");
const pool = new Pool({ connectionString: url });
const client = await pool.connect();

try {
  console.log(`branch: ${process.env.NEON_BRANCH ?? "unknown"}`);
  await client.query(
    "create table if not exists public.app_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const { rows } = await client.query("select name from public.app_migrations");
  const applied = new Set(rows.map((row) => row.name as string));

  for (const name of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (applied.has(name)) {
      console.log(`= ${name}`);
      continue;
    }
    await client.query("begin");
    try {
      await client.query(readFileSync(resolve(dir, name), "utf8"));
      await client.query("insert into public.app_migrations (name) values ($1)", [name]);
      await client.query("commit");
      console.log(`+ ${name}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
} finally {
  client.release();
  await pool.end();
}
