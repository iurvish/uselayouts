"use client";

import * as React from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { copyEventSlug } from "@/lib/open/package-manager";

export type CopySource = "cli" | "code" | "manual_deps" | "mcp";

function queueCopyEvent(slug: string, source: CopySource) {
  void fetch("/api/copies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slug, source }),
    // Survives the visitor leaving right after they copy.
    keepalive: true,
  }).then(
    (res) => {
      if (!res.ok) console.error("copy event not saved", res.status);
    },
    (error) => console.error("copy event not saved", error),
  );
}

/**
 * Gate clipboard writes behind auth. Logs a copy_events row when signed in.
 * Insert is fire-and-forget so copy UI does not wait on the network.
 */
export function useGatedCopy(options?: {
  componentSlug?: string;
  source?: CopySource;
}) {
  const { requireAuth, user, configured } = useAuth();
  const slug = options?.componentSlug
    ? copyEventSlug(options.componentSlug)
    : undefined;
  const source = options?.source ?? "cli";

  return React.useCallback(
    async (text: string) => {
      const ok = await requireAuth();
      if (!ok) return false;

      await navigator.clipboard.writeText(text);

      if (configured && user && slug) {
        queueCopyEvent(slug, source);
      }

      return true;
    },
    [requireAuth, configured, user, slug, source],
  );
}
