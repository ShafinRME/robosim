"use server";

import { createClient } from "@/lib/supabase/server";

// ── Start a new session ───────────────────────────────────────────────────────
export async function startSessionAction(): Promise<{
  success: boolean;
  error?: string;
  cooldownUntil?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  // Check existing session_limits row
  const { data: existing } = await supabase
    .from("session_limits")
    .select("*")
    .eq("user_id", user.id)
    .single();

  // If in cooldown, reject
  if (existing?.cooldown_until) {
    const cooldownEnd = new Date(existing.cooldown_until);
    if (cooldownEnd > new Date()) {
      return {
        success: false,
        error: "In cooldown period",
        cooldownUntil: existing.cooldown_until,
      };
    }
  }

  const now = new Date().toISOString();

  if (existing) {
    // Update existing row — new session started
    await supabase
      .from("session_limits")
      .update({
        session_start: now,
        session_end: null,
        cooldown_until: null,
      })
      .eq("user_id", user.id);
  } else {
    // First ever session — create row
    await supabase.from("session_limits").insert({
      user_id: user.id,
      session_start: now,
      session_end: null,
      cooldown_until: null,
      total_time_today: 0,
    });
  }

  // Also log to simulation_sessions
  await supabase.from("simulation_sessions").insert({
    user_id: user.id,
    started_at: now,
    robot_used: "ur5",
  });

  return { success: true };
}

// ── End session + set cooldown ────────────────────────────────────────────────
export async function endSessionAction(): Promise<{
  success: boolean;
  error?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("session_limits")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (!existing) return { success: false, error: "No active session found" };

  const now = new Date();
  const sessionStart = existing.session_start
    ? new Date(existing.session_start)
    : now;

  // Calculate duration
  const durationMinutes = Math.floor(
    (now.getTime() - sessionStart.getTime()) / 60000,
  );

  // Set cooldown 6 hours from now
  const cooldownUntil = new Date(
    now.getTime() + 6 * 60 * 60 * 1000,
  ).toISOString();

  await supabase
    .from("session_limits")
    .update({
      session_end: now.toISOString(),
      cooldown_until: cooldownUntil,
      total_time_today: (existing.total_time_today ?? 0) + durationMinutes,
    })
    .eq("user_id", user.id);

  // Update simulation_sessions — close the open session
  await supabase
    .from("simulation_sessions")
    .update({
      ended_at: now.toISOString(),
      duration_minutes: durationMinutes,
    })
    .eq("user_id", user.id)
    .is("ended_at", null);

  return { success: true };
}

// ── Start session for premium/admin — no limits, just logging ─────────────────
export async function startUnlimitedSessionAction(): Promise<{
  success: boolean;
  sessionId?: string;
  error?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  const { data, error } = await supabase
    .from("simulation_sessions")
    .insert({
      user_id: user.id,
      started_at: new Date().toISOString(),
      robot_used: "ur5",
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, error: "Could not start session" };
  }

  return { success: true, sessionId: data.id };
}

// ── Heartbeat: keep duration_minutes reasonably fresh for premium sessions ────
export async function heartbeatSessionAction(sessionId: string): Promise<void> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  const { data: session } = await supabase
    .from("simulation_sessions")
    .select("started_at")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .single();

  if (!session) return;

  const now = new Date();
  const durationMinutes = Math.floor(
    (now.getTime() - new Date(session.started_at).getTime()) / 60000,
  );

  // last_heartbeat_at is the source of truth for "is this session actually
  // still alive" — distinct from started_at, which only tells us when it
  // began. A session with a stale heartbeat (tab closed, crash, phone
  // sleep) gets lazily closed elsewhere using this timestamp, not now(),
  // so recorded duration reflects real usage rather than dead time.
  await supabase
    .from("simulation_sessions")
    .update({
      duration_minutes: durationMinutes,
      last_heartbeat_at: now.toISOString(),
    })
    .eq("id", sessionId)
    .eq("user_id", user.id);
}

// ── End unlimited session (called when leaving simulator) ─────────────────────
export async function endUnlimitedSessionAction(
  sessionId: string,
): Promise<void> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  const { data: session } = await supabase
    .from("simulation_sessions")
    .select("started_at")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .single();

  if (!session) return;

  const durationMinutes = Math.floor(
    (Date.now() - new Date(session.started_at).getTime()) / 60000,
  );

  await supabase
    .from("simulation_sessions")
    .update({
      ended_at: new Date().toISOString(),
      duration_minutes: durationMinutes,
    })
    .eq("id", sessionId)
    .eq("user_id", user.id);
}

// ── Check session status on page load ─────────────────────────────────────────
export async function checkSessionStatusAction(): Promise<{
  success: boolean;
  cooldownUntil: string | null;
  sessionActive: boolean;
  sessionStart: string | null;
  role: "normal" | "premium" | "admin";
  error?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "Not authenticated",
      cooldownUntil: null,
      sessionActive: false,
      sessionStart: null,
      role: "normal",
    };
  }

  // Get role from profiles table
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = (profile?.role as "normal" | "premium" | "admin") ?? "normal";

  // Premium/admin have no limits
  if (role !== "normal") {
    return {
      success: true,
      cooldownUntil: null,
      sessionActive: false,
      sessionStart: null,
      role,
    };
  }

  // Check session_limits for normal users
  const { data: limits } = await supabase
    .from("session_limits")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (!limits) {
    return {
      success: true,
      cooldownUntil: null,
      sessionActive: false,
      sessionStart: null,
      role,
    };
  }

  const inCooldown =
    limits.cooldown_until && new Date(limits.cooldown_until) > new Date();

  const sessionActive =
    !!limits.session_start && !limits.session_end && !inCooldown;

  return {
    success: true,
    cooldownUntil: inCooldown ? limits.cooldown_until : null,
    sessionActive,
    sessionStart: sessionActive ? limits.session_start : null,
    role,
  };
}

// ── Heartbeat for normal-tier sessions ────────────────────────────────────────
// Unlike unlimited (premium/admin) sessions, normal-tier sessions aren't
// tracked by session ID client-side — DashboardTimerBadge calls this by
// user_id instead, matching the same lookup pattern endSessionAction()
// already uses. Keeps last_heartbeat_at fresh so getActiveSessions() can
// distinguish "still actually open in a browser" from "abandoned tab,
// never got a chance to call endSessionAction."
export async function heartbeatNormalSessionAction(): Promise<void> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  await supabase
    .from("simulation_sessions")
    .update({ last_heartbeat_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("ended_at", null);
}

// ── Update robot_used when the user switches robots mid-session ──────────────
// startSessionAction() always inserts "ur5" as a session-start default
// since the simulator's default robot is UR5 and the session begins
// before any robot switch could happen. This keeps the DB record accurate
// once the user actually picks a different robot, rather than leaving
// every session permanently mislabeled "ur5" regardless of real usage.
export async function updateSessionRobotAction(robotId: string): Promise<void> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  await supabase
    .from("simulation_sessions")
    .update({ robot_used: robotId })
    .eq("user_id", user.id)
    .is("ended_at", null);
}

// ── Update robot_used for unlimited (premium/admin) sessions ─────────────────
// Unlike normal-tier sessions (matched by user_id + open row), unlimited
// sessions are tracked by an explicit sessionId returned from
// startUnlimitedSessionAction() — updating by ID here avoids any ambiguity
// if a user somehow has multiple concurrent unlimited session rows.
export async function updateUnlimitedSessionRobotAction(
  sessionId: string,
  robotId: string,
): Promise<void> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  await supabase
    .from("simulation_sessions")
    .update({ robot_used: robotId })
    .eq("id", sessionId)
    .eq("user_id", user.id);
}
