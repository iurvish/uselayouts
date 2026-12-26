import { unstable_cache } from "next/cache";

import type { CopyStats } from "@/lib/browse/ranking";
import { readCopyStats } from "@/lib/db/components";

const cachedCopyStats = unstable_cache(readCopyStats, ["copy-stats"], {
  revalidate: 300,
  tags: ["copy-stats"],
});

/**
 * Public copy totals for ranking.
 *
 * Cached so /browse stays static: these numbers change slowly, and are not
 * worth a query per visit.
 *
 * Fails soft. No database, a network blip or a schema change returns {}, and
 * the catalogue still ranks — new first, then alphabetically — instead of
 * 500ing the page over a sort key. Failures are thrown inside the cache, so an
 * empty result is never the thing that gets cached.
 */
export async function getCopyStats(): Promise<CopyStats> {
  try {
    return await cachedCopyStats();
  } catch {
    return {};
  }
}
