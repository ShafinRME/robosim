"use server";

import { createClient } from "@/lib/supabase/server";

export interface DashboardData {
  profile: {
    first_name: string;
    last_name: string;
    email: string;
    role: "normal" | "premium" | "admin";
    university: string | null;
    department: string | null;
    avatar_url: string | null;
    created_at: string;
  } | null;
  sessionLimits: {
    session_start: string | null;
    session_end: string | null;
    cooldown_until: string | null;
    total_time_today: number;
  } | null;
  tutorialProgress: {
    tutorial_number: number;
    completed_at: string | null;
    score: number | null;
  }[];
  recentSessions: {
    id: string;
    started_at: string;
    ended_at: string | null;
    duration_minutes: number | null;
    robot_used: string | null;
  }[];
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      profile: null,
      sessionLimits: null,
      tutorialProgress: [],
      recentSessions: [],
    };
  }

  const [profileRes, limitsRes, tutorialRes, sessionsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "first_name, last_name, email, role, university, department, avatar_url, created_at",
      )
      .eq("id", user.id)
      .single(),
    supabase
      .from("session_limits")
      .select("session_start, session_end, cooldown_until, total_time_today")
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("tutorial_progress")
      .select("tutorial_number, completed_at, score")
      .eq("user_id", user.id)
      .order("tutorial_number", { ascending: true }),
    supabase
      .from("simulation_sessions")
      .select("id, started_at, ended_at, duration_minutes, robot_used")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(5),
  ]);

  return {
    profile: profileRes.data,
    sessionLimits: limitsRes.data,
    tutorialProgress: tutorialRes.data ?? [],
    recentSessions: sessionsRes.data ?? [],
  };
}
