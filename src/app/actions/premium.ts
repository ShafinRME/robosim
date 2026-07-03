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
