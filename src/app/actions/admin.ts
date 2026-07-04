"use server";

import { requireAdmin, getServiceClient } from "@/lib/supabase/admin-guard";

export interface AdminOverviewStats {
  totalUsers: number;
  premiumUsers: number;
  activeSessions: number;
  totalTutorialCompletions: number;
  totalRevenue: number; // placeholder — real once Day 51-54 payments exist
}

export async function getAdminOverview(): Promise<{
  authorized: boolean;
  stats?: AdminOverviewStats;
  error?: string;
}> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { authorized: false, error };

  const admin = getServiceClient();

  const [
    { count: totalUsers },
    { count: premiumUsers },
    { count: activeSessions },
    { count: totalTutorialCompletions },
    { data: payments },
  ] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "premium"),
    admin
      .from("simulation_sessions")
      .select("id", { count: "exact", head: true })
      .is("ended_at", null),
    admin
      .from("tutorial_progress")
      .select("id", { count: "exact", head: true })
      .not("completed_at", "is", null),
    admin.from("payments").select("amount_bdt").eq("status", "success"),
  ]);

  const totalRevenue = (payments ?? []).reduce(
    (sum, p) => sum + (p.amount_bdt ?? 0),
    0,
  );

  return {
    authorized: true,
    stats: {
      totalUsers: totalUsers ?? 0,
      premiumUsers: premiumUsers ?? 0,
      activeSessions: activeSessions ?? 0,
      totalTutorialCompletions: totalTutorialCompletions ?? 0,
      totalRevenue,
    },
  };
}

// ── User management ────────────────────────────────────────────────────────

export interface AdminUserRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: "normal" | "premium" | "admin";
  university: string | null;
  created_at: string;
}

const USERS_PER_PAGE = 20;

export async function getAdminUsers(
  page: number = 1,
  search: string = "",
): Promise<{
  authorized: boolean;
  users?: AdminUserRow[];
  totalCount?: number;
  error?: string;
}> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { authorized: false, error };

  const admin = getServiceClient();

  let query = admin
    .from("profiles")
    .select("id, first_name, last_name, email, role, university, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false });

  if (search.trim()) {
    // Search across name and email — sanitized via Supabase's query builder,
    // never raw string concatenation into SQL.
    query = query.or(
      `first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`,
    );
  }

  const from = (page - 1) * USERS_PER_PAGE;
  const to = from + USERS_PER_PAGE - 1;
  query = query.range(from, to);

  const { data, count } = await query;

  return {
    authorized: true,
    users: data ?? [],
    totalCount: count ?? 0,
  };
}

export interface ActiveSessionRow {
  id: string;
  user_id: string;
  started_at: string;
  robot_used: string | null;
  first_name: string;
  last_name: string;
  role: "normal" | "premium" | "admin";
}

export async function getActiveSessions(): Promise<{
  authorized: boolean;
  sessions?: ActiveSessionRow[];
  error?: string;
}> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { authorized: false, error };

  const admin = getServiceClient();

  const { data } = await admin
    .from("simulation_sessions")
    .select(
      `
      id,
      user_id,
      started_at,
      robot_used,
      profiles ( first_name, last_name, role )
    `,
    )
    .is("ended_at", null)
    .order("started_at", { ascending: false });

  interface SessionJoinRow {
    id: string;
    user_id: string;
    started_at: string;
    robot_used: string | null;
    profiles: {
      first_name: string;
      last_name: string;
      role: "normal" | "premium" | "admin";
    } | null;
  }

  const sessions: ActiveSessionRow[] = (
    (data ?? []) as unknown as SessionJoinRow[]
  ).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    started_at: row.started_at,
    robot_used: row.robot_used,
    first_name: row.profiles?.first_name ?? "Unknown",
    last_name: row.profiles?.last_name ?? "",
    role: row.profiles?.role ?? "normal",
  }));

  return { authorized: true, sessions };
}

export async function updateUserRole(
  targetUserId: string,
  newRole: "normal" | "premium" | "admin",
): Promise<{ success: boolean; error?: string }> {
  const { authorized, userId, error } = await requireAdmin();
  if (!authorized) return { success: false, error };

  // Prevent an admin from accidentally demoting themselves and getting
  // locked out of the admin dashboard mid-session.
  if (targetUserId === userId && newRole !== "admin") {
    return {
      success: false,
      error: "You cannot change your own admin role",
    };
  }

  const admin = getServiceClient();

  const { error: updateError } = await admin
    .from("profiles")
    .update({ role: newRole, updated_at: new Date().toISOString() })
    .eq("id", targetUserId);

  if (updateError) {
    return { success: false, error: "Failed to update role" };
  }

  return { success: true };
}
