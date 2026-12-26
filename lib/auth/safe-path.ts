/**
 * A same-site path to land on after login. `next` comes from the URL, so
 * anything that resolves to another origin falls back instead.
 */
export function safeNextPath(
  next: string | null,
  origin: string,
  fallback = "/browse",
): string {
  if (!next || !next.startsWith("/")) return fallback;
  try {
    const url = new URL(next, origin);
    if (url.origin !== origin) return fallback;
    const path = url.pathname + url.search + url.hash;
    // "/a/..//evil.com" resolves to a path that reads as another host.
    return path.startsWith("//") ? fallback : path;
  } catch {
    return fallback;
  }
}
