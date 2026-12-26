import "server-only";

import { createNeonAuth } from "@neon/auth/next/server";

/** False in a checkout with no Neon env: the site still runs, without login. */
export function isAuthConfigured(): boolean {
  return Boolean(
    process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET,
  );
}

let cached: ReturnType<typeof createNeonAuth> | undefined;

/** Neon Auth for route handlers, server components and the proxy. */
export function getAuth() {
  if (!isAuthConfigured()) return null;
  cached ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  });
  return cached;
}

/** The signed-in user for this request, or null. */
export async function getSessionUser() {
  const auth = getAuth();
  if (!auth) return null;
  const { data } = await auth.getSession();
  return data?.user ?? null;
}
