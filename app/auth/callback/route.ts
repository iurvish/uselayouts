import { NextResponse } from "next/server";

import { getAuth } from "@/lib/auth/server";
import { safeNextPath } from "@/lib/auth/safe-path";

const VERIFIER = "neon_auth_session_verifier";

/**
 * Where Google and emailed links land, carrying a one-time verifier that is
 * traded here for a session cookie.
 *
 * Neon's own middleware can do this for Google, but it skips any request
 * without the challenge cookie, and emailed links never have one. Asking the
 * session endpoint directly covers both.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNextPath(searchParams.get("next"), origin);

  const auth = getAuth();
  if (!auth) return NextResponse.redirect(new URL(next, origin));

  const sessionUrl = new URL("/api/auth/get-session", origin);
  const verifier = searchParams.get(VERIFIER);
  if (verifier) sessionUrl.searchParams.set(VERIFIER, verifier);

  const session = await auth.handler().GET(
    new Request(sessionUrl, { headers: request.headers }),
    { params: Promise.resolve({ path: ["get-session"] }) },
  );
  const data = session.ok ? await session.json().catch(() => null) : null;

  const response = NextResponse.redirect(
    new URL(data?.user ? next : "/browse?auth=error", origin),
  );
  for (const cookie of session.headers.getSetCookie()) {
    response.headers.append("Set-Cookie", cookie);
  }
  // The URL held a login credential, so keep it out of caches.
  response.headers.set("Cache-Control", "no-store");
  return response;
}
