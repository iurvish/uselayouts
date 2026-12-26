import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth/server";
import { getSql } from "@/lib/db/client";
import { displayPrefix, generateApiKey, hashApiKey } from "@/lib/mcp/keys";

/**
 * The signed-in visitor's MCP key. Every query filters on the session's user
 * id, which is what keeps one person out of another's key.
 */
async function session() {
  const sql = getSql();
  const user = sql ? await getSessionUser() : null;
  return sql && user ? { sql, userId: user.id } : null;
}

const unauthorized = () =>
  NextResponse.json({ error: "Sign in to manage your API key." }, { status: 401 });

function failed(error: unknown) {
  console.error("[keys]", error);
  return NextResponse.json(
    { error: "Something went wrong. Try again in a moment." },
    { status: 500 },
  );
}

type KeyRow = { key_prefix: string; created_at: Date; last_used_at: Date | null };

const present = (row: KeyRow) => ({
  prefix: row.key_prefix,
  createdAt: row.created_at,
  lastUsedAt: row.last_used_at,
});

export async function GET() {
  const auth = await session();
  if (!auth) return unauthorized();

  try {
    const [row] = await auth.sql`
      select key_prefix, created_at, last_used_at
      from public.api_keys where user_id = ${auth.userId}`;
    return NextResponse.json({ key: row ? present(row as KeyRow) : null });
  } catch (error) {
    return failed(error);
  }
}

/** Generates a key, replacing any existing one. The plaintext leaves only here. */
export async function POST() {
  const auth = await session();
  if (!auth) return unauthorized();

  const secret = generateApiKey();
  try {
    // One statement, so the old key dies in the same instant the new one works.
    const [row] = await auth.sql`
      insert into public.api_keys (user_id, key_hash, key_prefix)
      values (${auth.userId}, ${hashApiKey(secret)}, ${displayPrefix(secret)})
      on conflict (user_id) do update set
        key_hash = excluded.key_hash,
        key_prefix = excluded.key_prefix,
        created_at = now(),
        last_used_at = null
      returning key_prefix, created_at, last_used_at`;
    return NextResponse.json(
      { secret, key: present(row as KeyRow) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return failed(error);
  }
}

export async function DELETE() {
  const auth = await session();
  if (!auth) return unauthorized();

  try {
    await auth.sql`delete from public.api_keys where user_id = ${auth.userId}`;
    return NextResponse.json({ key: null });
  } catch (error) {
    return failed(error);
  }
}
