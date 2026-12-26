import { z } from "zod";

import { getSessionUser } from "@/lib/auth/server";
import { getSql } from "@/lib/db/client";

const Body = z.object({
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/),
  source: z.enum(["cli", "code", "manual_deps"]),
});

/** Log a copy for the signed-in user. The user id only ever comes from the session. */
export async function POST(request: Request) {
  const sql = getSql();
  if (!sql) return Response.json({ error: "Not configured" }, { status: 503 });

  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    await sql`
      insert into public.copy_events (user_id, component_slug, source)
      values (${user.id}, ${body.data.slug}, ${body.data.source})`;
  } catch (error) {
    console.error("[copies]", error);
    return Response.json({ error: "Could not save" }, { status: 500 });
  }
  return new Response(null, { status: 204 });
}
