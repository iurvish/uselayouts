-- Personal API keys for the hosted MCP endpoint (/api/mcp).
--
-- One key per person: the dialog offers generate, copy, regenerate and revoke,
-- and a second key would only be a second thing to lose. Regenerating replaces
-- the row's hash, so the old key stops working the moment the new one exists.
--
-- Only a SHA-256 of the key is stored. The plaintext is shown once, in the
-- response that created it, and never again.
create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references neon_auth."user" (id) on delete cascade,
  key_hash text not null unique,
  -- "ul_a1b2c3d4", enough to recognise a key without being able to use it.
  key_prefix text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
