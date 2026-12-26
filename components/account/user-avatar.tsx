"use client";

/* eslint-disable @next/next/no-img-element -- provider avatars, remote and tiny. */

import * as React from "react";

import type { AuthUser } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

export function userDisplayName(user: AuthUser) {
  return user.name || null;
}

function userInitials(user: AuthUser) {
  const name = userDisplayName(user) || user.email || "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]!}${parts[1]![0]!}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function UserAvatar({
  user,
  size = 36,
  className,
}: {
  user: AuthUser;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);
  const src = user.image;

  React.useEffect(() => {
    setFailed(false);
  }, [user.id, src]);

  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#2a2a2e] text-[11px] font-medium text-white shadow-[0px_0px_0px_1px_rgba(255,255,255,0.08)]",
        className,
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          className="size-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden>{userInitials(user)}</span>
      )}
    </span>
  );
}
