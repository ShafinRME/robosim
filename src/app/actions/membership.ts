"use server";

import { createClient } from "@/lib/db/server";
import { expireMembership } from "@/lib/auth/core";

// ── Check if current user's membership is still valid ─────────────────────────
export async function checkMembershipExpiry(): Promise<{
  success: boolean;
  isExpired: boolean;
  expiresAt: string | null;
  daysRemaining: number;
  wasDowngraded: boolean;
  error?: string;
}> {
  const db = await createClient();

  const {
    data: { user },
  } = await db.auth.getUser();

  if (!user) {
    return {
      success: false,
      isExpired: false,
      expiresAt: null,
      daysRemaining: 0,
      wasDowngraded: false,
      error: "Not authenticated",
    };
  }

  // Get current role from DB
  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  // Normal/admin users — no expiry to check
  if (!profile || profile.role === "normal" || profile.role === "admin") {
    return {
      success: true,
      isExpired: false,
      expiresAt: null,
      daysRemaining: 0,
      wasDowngraded: false,
    };
  }

  // Premium user — check active membership
  const { data: membership } = await db
    .from("memberships")
    .select("expires_at, is_active")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("expires_at", { ascending: false })
    .limit(1)
    .single();

  // No active membership record at all — shouldn't normally happen
  // but treat as expired to be safe
  if (!membership) {
    await downgradeToNormal(user.id);
    return {
      success: true,
      isExpired: true,
      expiresAt: null,
      daysRemaining: 0,
      wasDowngraded: true,
    };
  }

  const expiresAt = new Date(membership.expires_at);
  const now = new Date();
  const isExpired = expiresAt <= now;
  const daysRemaining = Math.max(
    0,
    Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
  );

  if (isExpired) {
    await downgradeToNormal(user.id, membership.expires_at);
    return {
      success: true,
      isExpired: true,
      expiresAt: membership.expires_at,
      daysRemaining: 0,
      wasDowngraded: true,
    };
  }

  return {
    success: true,
    isExpired: false,
    expiresAt: membership.expires_at,
    daysRemaining,
    wasDowngraded: false,
  };
}

// ── Internal: downgrade a user from premium → normal ─────────────────────────
// The database rechecks the actual membership expiry before changing a role.
async function downgradeToNormal(
  userId: string,
  expiredAt?: string,
): Promise<void> {
  await expireMembership(userId);

  console.log(
    `[MEMBERSHIP] User ${userId} downgraded to normal — expired at ${expiredAt ?? "unknown"}`,
  );
}
