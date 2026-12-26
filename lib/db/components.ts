import "server-only";

import { getSql } from "@/lib/db/client";

/** Mirror a component's metadata. The filesystem stays the source of truth. */
export async function upsertComponentRow(row: {
  slug: string;
  title: string;
  description?: string;
  category?: string | null;
  poster_url?: string | null;
  video_url?: string | null;
  dependencies?: string[];
}) {
  const sql = getSql();
  if (!sql) return;

  await sql`
    insert into public.components
      (slug, title, description, category, poster_url, video_url, dependencies)
    values (
      ${row.slug}, ${row.title}, ${row.description ?? ""}, ${row.category ?? null},
      ${row.poster_url ?? null}, ${row.video_url ?? null}, ${row.dependencies ?? []}
    )
    on conflict (slug) do update set
      title = excluded.title,
      description = excluded.description,
      category = excluded.category,
      poster_url = excluded.poster_url,
      video_url = excluded.video_url,
      dependencies = excluded.dependencies,
      updated_at = now()`;
}

export async function deleteComponentRow(slug: string) {
  const sql = getSql();
  if (!sql) return;
  await sql`delete from public.components where slug = ${slug}`;
}

/**
 * Copy totals with timestamps, keyed by registry slug. `copies` alone cannot
 * tell a component copied 50 times last week from one copied 50 times last
 * winter, so `last_copied_at` comes along. Throws if the query fails.
 */
export async function readCopyStats(): Promise<
  Record<string, { copies: number; lastCopiedAt: string | null }>
> {
  const sql = getSql();
  if (!sql) return {};

  const rows = await sql`
    select component_slug, copies, last_copied_at from public.component_copy_counts`;

  return Object.fromEntries(
    rows.map((row) => [
      String(row.component_slug),
      {
        copies: Number(row.copies) || 0,
        lastCopiedAt: row.last_copied_at
          ? new Date(row.last_copied_at).toISOString()
          : null,
      },
    ]),
  );
}

/** Uncached totals for admin, empty if the database cannot be reached. */
export async function getComponentCopyStats() {
  try {
    return await readCopyStats();
  } catch (error) {
    console.error("[copy-stats]", error);
    return {};
  }
}
