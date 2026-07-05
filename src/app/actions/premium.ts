"use server";

import { createClient } from "@/lib/supabase/server";

export interface PremiumStats {
  totalSessions: number;
  totalMinutes: number;
  benchmarkCount: number;
}

export async function getPremiumStats(): Promise<PremiumStats> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { totalSessions: 0, totalMinutes: 0, benchmarkCount: 0 };
  }

  // Aggregate session stats — count + sum duration in one query using RPC
  // would be ideal, but for now two lightweight queries keep this simple
  // and readable without needing a Postgres function.
  const { data: sessions, count } = await supabase
    .from("simulation_sessions")
    .select("duration_minutes", { count: "exact" })
    .eq("user_id", user.id)
    .not("duration_minutes", "is", null);

  const totalMinutes = (sessions ?? []).reduce(
    (sum, s) => sum + (s.duration_minutes ?? 0),
    0,
  );

  const { count: benchmarkCount } = await supabase
    .from("robot_designs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  return {
    totalSessions: count ?? 0,
    totalMinutes,
    benchmarkCount: benchmarkCount ?? 0,
  };
}

// ── Research data export — premium/admin only, enforced server-side ───────────
export async function exportResearchData(): Promise<{
  success: boolean;
  error?: string;
  data?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  // 🔒 Server-side role re-check — never trust that only premium users
  // could reach this action just because the UI hides the button for
  // normal users. Server Actions are callable directly; always re-verify.
  if (profile?.role !== "premium" && profile?.role !== "admin") {
    return { success: false, error: "Premium access required" };
  }

  const [sessionsRes, tutorialRes, testsRes] = await Promise.all([
    supabase
      .from("simulation_sessions")
      .select("*")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false }),
    supabase.from("tutorial_progress").select("*").eq("user_id", user.id),
    supabase.from("test_submissions").select("*").eq("user_id", user.id),
  ]);

  const exportBundle = {
    exported_at: new Date().toISOString(),
    user_id: user.id,
    simulation_sessions: sessionsRes.data ?? [],
    tutorial_progress: tutorialRes.data ?? [],
    test_submissions: testsRes.data ?? [],
  };

  return {
    success: true,
    data: JSON.stringify(exportBundle, null, 2),
  };
}

// ── Premium user payment history ─────────────────────────────────────────────
export interface UserPaymentRow {
  id: string;
  amount_bdt: number;
  premium_amount_bdt: number;
  coffee_amount_bdt: number;
  bkash_number: string;
  transaction_id: string;
  status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

export interface MembershipInfo {
  started_at: string;
  expires_at: string;
  is_active: boolean;
  daysRemaining: number;
}

export async function getUserPaymentHistory(): Promise<{
  success: boolean;
  payments?: UserPaymentRow[];
  membership?: MembershipInfo | null;
  error?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  const [paymentsRes, membershipRes] = await Promise.all([
    supabase
      .from("payments")
      .select(
        "id, amount_bdt, premium_amount_bdt, coffee_amount_bdt, bkash_number, transaction_id, status, rejection_reason, submitted_at, reviewed_at",
      )
      .eq("user_id", user.id)
      .order("submitted_at", { ascending: false }),
    supabase
      .from("memberships")
      .select("started_at, expires_at, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("started_at", { ascending: false })
      .limit(1)
      .single(),
  ]);

  let membership: MembershipInfo | null = null;
  if (membershipRes.data) {
    const expiresAt = new Date(membershipRes.data.expires_at);
    const daysRemaining = Math.max(
      0,
      Math.ceil((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
    );
    membership = {
      started_at: membershipRes.data.started_at,
      expires_at: membershipRes.data.expires_at,
      is_active: membershipRes.data.is_active,
      daysRemaining,
    };
  }

  return {
    success: true,
    payments: paymentsRes.data ?? [],
    membership,
  };
}
