"use client";

import * as React from "react";

import { useAuth } from "@/components/auth/auth-provider";

/** Matches the database trigger on public.feedback. */
export const FEEDBACK_COOLDOWN_DAYS = 14;

/**
 * Whether this visitor still has their say for the fortnight.
 *
 * `null` while unknown — callers should render nothing rather than show a
 * button they are about to take away. The database trigger is the actual
 * limit; this only decides what to put on screen.
 */
export function useFeedbackEligibility() {
  const { user, configured } = useAuth();
  const [canSubmit, setCanSubmit] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    if (!configured || !user) {
      setCanSubmit(null);
      return;
    }

    let cancelled = false;
    setCanSubmit(null);

    void fetch("/api/feedback")
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return (await res.json()) as { lastSubmittedAt: string | null };
      })
      .then(({ lastSubmittedAt }) => {
        if (cancelled) return;
        if (!lastSubmittedAt) {
          setCanSubmit(true);
          return;
        }
        const next = new Date(lastSubmittedAt);
        next.setDate(next.getDate() + FEEDBACK_COOLDOWN_DAYS);
        setCanSubmit(next <= new Date());
      })
      .catch(() => {
        // On a read failure, let them try: the trigger still holds the line.
        if (!cancelled) setCanSubmit(true);
      });

    return () => {
      cancelled = true;
    };
  }, [configured, user]);

  const markSubmitted = React.useCallback(() => setCanSubmit(false), []);

  return { canSubmit, markSubmitted };
}
