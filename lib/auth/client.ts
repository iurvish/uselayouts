"use client";

import { createAuthClient } from "@neon/auth/next";

/** Talks to Neon Auth through our own /api/auth routes. */
export const authClient = createAuthClient();

export type AuthUser = {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
};
