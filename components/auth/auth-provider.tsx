"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { authClient, type AuthUser } from "@/lib/auth/client";

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  configured: boolean;
  loginOpen: boolean;
  openLogin: () => void;
  closeLogin: () => void;
  /**
   * If signed in (or Neon Auth unset in local/dev), runs `action`.
   * Otherwise opens the login dialog and runs `action` after a successful sign-in.
   */
  requireAuth: (action?: () => void | Promise<void>) => Promise<boolean>;
  signOut: () => Promise<void>;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

async function fetchUser(): Promise<AuthUser | null> {
  const { data } = await authClient.getSession();
  return data?.user ?? null;
}

export function AuthProvider({
  configured,
  children,
}: {
  /** Whether Neon Auth is set up. The server knows; its env is not public. */
  configured: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(configured);
  const [loginOpen, setLoginOpen] = React.useState(false);
  const pendingActionRef = React.useRef<(() => void | Promise<void>) | null>(
    null,
  );

  // `user` is mirrored into a ref because `requireAuth` reads it *after* an
  // await, where the state captured in its closure would be stale.
  const userRef = React.useRef<AuthUser | null>(null);
  const applyUser = React.useCallback((next: AuthUser | null) => {
    userRef.current = next;
    setUser(next);
  }, []);

  // Settles when the initial session fetch does. `requireAuth` awaits it so
  // a click made while the session is still in flight does not show the login
  // dialog to someone who is already signed in.
  const sessionReadyRef = React.useRef<Promise<void> | null>(null);

  const runPending = React.useCallback(() => {
    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    if (pending) void pending();
  }, []);

  const clearPending = React.useCallback(() => {
    pendingActionRef.current = null;
  }, []);

  React.useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    // A missing session resolves empty, but a failed request rejects, so settle
    // on both paths or a flaky network leaves `loading` true forever.
    sessionReadyRef.current = fetchUser()
      .catch(() => null)
      .then((next) => {
        if (cancelled) return;
        applyUser(next);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applyUser, configured]);

  // An emailed link opens in a new tab. When the visitor comes back to this one
  // with the dialog still open, pick up the session and finish what they started.
  React.useEffect(() => {
    if (!configured || !loginOpen) return;
    let cancelled = false;

    const check = () => {
      if (document.visibilityState !== "visible") return;
      fetchUser().then(
        (next) => {
          if (cancelled || !next || userRef.current) return;
          applyUser(next);
          setLoginOpen(false);
          runPending();
        },
        () => {},
      );
    };

    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [applyUser, configured, loginOpen, runPending]);

  // Close login on in-app navigation or browser back/forward.
  React.useEffect(() => {
    setLoginOpen(false);
    clearPending();
  }, [pathname, clearPending]);

  React.useEffect(() => {
    const onPopState = () => {
      setLoginOpen(false);
      clearPending();
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [clearPending]);

  const openLogin = React.useCallback(() => setLoginOpen(true), []);
  const closeLogin = React.useCallback(() => {
    clearPending();
    setLoginOpen(false);
  }, [clearPending]);

  const requireAuth = React.useCallback(
    async (action?: () => void | Promise<void>) => {
      if (!configured) {
        await action?.();
        return true;
      }
      // Wait out the initial session fetch before deciding to prompt.
      if (!userRef.current) await sessionReadyRef.current;
      if (userRef.current) {
        await action?.();
        return true;
      }
      pendingActionRef.current = action ?? null;
      setLoginOpen(true);
      return false;
    },
    [configured],
  );

  const signOut = React.useCallback(async () => {
    if (!configured) return;
    await authClient.signOut();
    applyUser(null);
  }, [applyUser, configured]);

  const value = React.useMemo(
    () => ({
      user,
      loading,
      configured,
      loginOpen,
      openLogin,
      closeLogin,
      requireAuth,
      signOut,
    }),
    [
      user,
      loading,
      configured,
      loginOpen,
      openLogin,
      closeLogin,
      requireAuth,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
