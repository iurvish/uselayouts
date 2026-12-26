import { z } from "zod";

import { getSessionUser } from "@/lib/auth/server";
import { getSql } from "@/lib/db/client";

const Body = z.object({
  rating: z.number().int().min(1).max(5).nullable(),
  comment: z.string().trim().min(30).max(2000),
  path: z.string().max(500).nullable(),
});

/** When the signed-in user last left feedback, so the dialog can show the cooldown. */
export async function GET() {
  const sql = getSql();
  if (!sql) return Response.json({ error: "Not configured" }, { status: 503 });

  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [last] = await sql`
      select created_at from public.feedback
      where user_id = ${user.id} order by created_at desc limit 1`;
    return Response.json(
      { lastSubmittedAt: last ? new Date(last.created_at).toISOString() : null },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[feedback]", error);
    return Response.json({ error: "Could not load" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const sql = getSql();
  if (!sql) return Response.json({ error: "Not configured" }, { status: 503 });

  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const { rating, comment, path } = body.data;
  try {
    await sql`
      insert into public.feedback (user_id, rating, comment, path)
      values (${user.id}, ${rating}, ${comment}, ${path})`;
  } catch (error) {
    // The fortnight limit lives in a trigger, so it holds under double submits.
    if (error instanceof Error && error.message.includes("feedback_rate_limited")) {
      return Response.json({ error: "feedback_rate_limited" }, { status: 429 });
    }
    console.error("[feedback]", error);
    return Response.json({ error: "Could not save" }, { status: 500 });
  }
  return new Response(null, { status: 204 });
}
