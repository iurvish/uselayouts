import { NextResponse, type NextRequest } from "next/server";

import { getAuth } from "@/lib/auth/server";

/**
 * Keeps the session fresh for /admin, whose layout reads it in a server
 * component and cannot set cookies itself. /admin stays "public" here because
 * that layout decides who gets in, and answers 404 to the rest.
 *
 * Everything else is left alone: the site is public, and the browser refreshes
 * its own session through /api/auth. That also keeps admin media uploads out of
 * here, where Next would buffer and truncate their bodies.
 */
export default function proxy(request: NextRequest) {
  const auth = getAuth();
  if (!auth) return NextResponse.next();
  return auth.middleware({ publicRoutes: ["/admin"] })(request);
}

export const config = {
  matcher: ["/admin/:path*"],
};
