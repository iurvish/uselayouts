export function assertDevOnly() {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("Admin APIs are only available in development.");
  }
}

export function isDev() {
  return process.env.NODE_ENV === "development";
}

/**
 * Who may open /admin outside development.
 *
 * Unset means nobody: the filesystem-backed admin tools only work locally,
 * so production access is the exception and has to be named. Fails closed.
 */
function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export async function isAdminUser() {
  const allowed = adminEmails();
  if (allowed.length === 0) return false;

  const { getSessionUser } = await import("@/lib/auth/server");
  try {
    const user = await getSessionUser();
    // An address nobody has proven they own must never match the allowlist.
    if (!user?.emailVerified) return false;
    return allowed.includes(user.email.toLowerCase());
  } catch {
    return false;
  }
}
