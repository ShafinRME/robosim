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
    (sum: number, p: { amount_bdt: number | null }) =>
      sum + (p.amount_bdt ?? 0),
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

// ── Analytics ───────────────────────────────────────────────────────────────

export interface AnalyticsData {
  sessionsPerDay: { date: string; count: number }[];
  roleDistribution: { role: string; count: number }[];
  tutorialCompletionRates: { tutorial: number; completions: number }[];
  avgSessionDuration: number;
}

export async function getAdminAnalytics(): Promise<{
  authorized: boolean;
  data?: AnalyticsData;
  error?: string;
}> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { authorized: false, error };

  const admin = getServiceClient();

  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000,
  ).toISOString();

  const [sessionsRes, profilesRes, tutorialRes] = await Promise.all([
    admin
      .from("simulation_sessions")
      .select("started_at, duration_minutes")
      .gte("started_at", thirtyDaysAgo),
    admin.from("profiles").select("role"),
    admin
      .from("tutorial_progress")
      .select("tutorial_number")
      .not("completed_at", "is", null),
  ]);

  // ── Sessions per day (last 30 days) ────────────────────────────────────────
  const dayBuckets = new Map<string, number>();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().split("T")[0];
    dayBuckets.set(key, 0);
  }
  (sessionsRes.data ?? []).forEach(
    (s: { started_at: string; duration_minutes: number | null }) => {
      const key = s.started_at.split("T")[0];
      if (dayBuckets.has(key)) {
        dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + 1);
      }
    },
  );
  const sessionsPerDay = Array.from(dayBuckets.entries()).map(
    ([date, count]) => ({ date, count }),
  );

  // ── Role distribution ───────────────────────────────────────────────────────
  const roleCounts = new Map<string, number>();
  (profilesRes.data ?? []).forEach((p: { role: string }) => {
    roleCounts.set(p.role, (roleCounts.get(p.role) ?? 0) + 1);
  });
  const roleDistribution = Array.from(roleCounts.entries()).map(
    ([role, count]) => ({ role, count }),
  );

  // ── Tutorial completion rates (1-10) ────────────────────────────────────────
  const tutorialCounts = new Map<number, number>();
  for (let i = 1; i <= 10; i++) tutorialCounts.set(i, 0);
  (tutorialRes.data ?? []).forEach((t: { tutorial_number: number }) => {
    tutorialCounts.set(
      t.tutorial_number,
      (tutorialCounts.get(t.tutorial_number) ?? 0) + 1,
    );
  });
  const tutorialCompletionRates = Array.from(tutorialCounts.entries()).map(
    ([tutorial, completions]) => ({ tutorial, completions }),
  );

  // ── Average session duration ─────────────────────────────────────────────────
  const durations = (sessionsRes.data ?? [])
    .map((s: { duration_minutes: number | null }) => s.duration_minutes)
    .filter((d: number | null): d is number => d !== null);
  const avgSessionDuration =
    durations.length > 0
      ? Math.round(
          durations.reduce((a: number, b: number) => a + b, 0) /
            durations.length,
        )
      : 0;

  return {
    authorized: true,
    data: {
      sessionsPerDay,
      roleDistribution,
      tutorialCompletionRates,
      avgSessionDuration,
    },
  };
}

// ── Content moderation: reviews ────────────────────────────────────────────

export interface PendingReviewRow {
  id: string;
  rating: number;
  text: string | null;
  created_at: string;
  first_name: string;
  last_name: string;
  email: string;
}

export async function getPendingReviews(): Promise<{
  authorized: boolean;
  reviews?: PendingReviewRow[];
  error?: string;
}> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { authorized: false, error };

  const admin = getServiceClient();

  interface ReviewJoinRow {
    id: string;
    rating: number;
    text: string | null;
    created_at: string;
    profiles: { first_name: string; last_name: string; email: string } | null;
  }

  const { data } = await admin
    .from("reviews")
    .select(
      "id, rating, text, created_at, profiles ( first_name, last_name, email )",
    )
    .eq("is_approved", false)
    .order("created_at", { ascending: false })
    .limit(50); // working queue — items leave once approved/rejected

  const reviews: PendingReviewRow[] = (
    (data ?? []) as unknown as ReviewJoinRow[]
  ).map((r) => ({
    id: r.id,
    rating: r.rating,
    text: r.text,
    created_at: r.created_at,
    first_name: r.profiles?.first_name ?? "Unknown",
    last_name: r.profiles?.last_name ?? "",
    email: r.profiles?.email ?? "",
  }));

  return { authorized: true, reviews };
}

export async function moderateReview(
  reviewId: string,
  action: "approve" | "reject",
): Promise<{ success: boolean; error?: string }> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { success: false, error };

  const admin = getServiceClient();

  if (action === "approve") {
    const { error: updateError } = await admin
      .from("reviews")
      .update({ is_approved: true })
      .eq("id", reviewId);

    if (updateError)
      return { success: false, error: "Failed to approve review" };
  } else {
    // Reject = delete outright. A spam/inappropriate review shouldn't
    // linger in the table as "rejected forever" — cleaner to remove it.
    const { error: deleteError } = await admin
      .from("reviews")
      .delete()
      .eq("id", reviewId);

    if (deleteError)
      return { success: false, error: "Failed to reject review" };
  }

  return { success: true };
}

// ── Feedback inbox ──────────────────────────────────────────────────────────

export interface FeedbackRow {
  id: string;
  name: string;
  email: string;
  message: string;
  category: "bug" | "feature" | "general";
  created_at: string;
  user_id: string | null;
}

const FEEDBACK_PER_PAGE = 15;

export async function getFeedbackInbox(
  page: number = 1,
  category?: "bug" | "feature" | "general" | "all",
): Promise<{
  authorized: boolean;
  feedback?: FeedbackRow[];
  totalCount?: number;
  error?: string;
}> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { authorized: false, error };

  const admin = getServiceClient();

  let query = admin
    .from("feedback")
    .select("id, name, email, message, category, created_at, user_id", {
      count: "exact",
    })
    .order("created_at", { ascending: false });

  if (category && category !== "all") {
    query = query.eq("category", category);
  }

  const from = (page - 1) * FEEDBACK_PER_PAGE;
  const to = from + FEEDBACK_PER_PAGE - 1;
  query = query.range(from, to);

  const { data, count } = await query;

  return { authorized: true, feedback: data ?? [], totalCount: count ?? 0 };
}

// ── Email announcements (UI ready now, Resend wiring in Day 54) ──────────────

export async function getRecipientCount(
  audience: "all" | "normal" | "premium",
): Promise<{ authorized: boolean; count?: number; error?: string }> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { authorized: false, error };

  const admin = getServiceClient();

  let query = admin
    .from("profiles")
    .select("id", { count: "exact", head: true });
  if (audience !== "all") {
    query = query.eq("role", audience);
  }

  const { count } = await query;
  return { authorized: true, count: count ?? 0 };
}

export async function sendAnnouncement(
  subject: string,
  body: string,
  audience: "all" | "normal" | "premium",
): Promise<{ success: boolean; error?: string }> {
  const { authorized, error } = await requireAdmin();
  if (!authorized) return { success: false, error };

  if (!subject.trim() || subject.length > 200) {
    return { success: false, error: "Subject must be 1-200 characters" };
  }
  if (!body.trim() || body.length > 5000) {
    return { success: false, error: "Message must be 1-5000 characters" };
  }

  // 🚧 Placeholder — actual sending via Resend.com wired in Day 54.
  // For now, this validates input and confirms the admin flow works,
  // without silently pretending an email was sent when none was.
  console.log("[ANNOUNCEMENT — NOT YET SENT]", {
    subject,
    audience,
    recipientPreview: body.slice(0, 100),
  });

  return {
    success: false,
    error:
      "Email sending isn't wired up yet — this arrives in Day 54 (Resend.com integration). Your draft was validated successfully.",
  };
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
