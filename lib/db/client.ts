import "server-only";

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let cached: NeonQueryFunction<false, false> | undefined;

/** Neon over HTTP. Null when DATABASE_URL is unset, so callers can degrade. */
export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  cached ??= neon(url);
  return cached;
}
