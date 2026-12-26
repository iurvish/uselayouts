import { NextResponse } from "next/server";

import { getSql } from "@/lib/db/client";

function normalizeEmail(value: unknown) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (!email || !email.includes("@") || email.length > 320) return null;
  return email;
}

/** Returns whether an auth user already exists for this email. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = normalizeEmail(
    body && typeof body === "object" && "email" in body
      ? (body as { email?: unknown }).email
      : null,
  );
  if (!email) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const sql = getSql();
  if (!sql) return NextResponse.json({ exists: false });

  try {
    const rows = await sql`
      select 1 from neon_auth."user" where email = ${email} limit 1`;
    return NextResponse.json({ exists: rows.length > 0 });
  } catch (err) {
    console.error("[auth/email-exists]", err);
    return NextResponse.json({ exists: false });
  }
}
