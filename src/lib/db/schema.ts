export type Role = "normal" | "premium" | "admin";
export interface Profile {
  id: string; email: string; first_name: string; last_name: string;
  role: Role; university: string | null; department: string | null;
  avatar_url: string | null; created_at: string; updated_at: string;
}
interface Owned { id: string; user_id: string; created_at: string }
interface Joined { profiles: Profile | null }
export interface Tables {
  profiles: Profile;
  session_limits: Owned & { session_start: string | null; session_end: string | null; cooldown_until: string | null; total_time_today: number };
  simulation_sessions: Owned & Joined & { started_at: string; ended_at: string | null; duration_minutes: number | null; robot_used: string | null; last_heartbeat_at: string };
  tutorial_progress: Owned & { tutorial_number: number; started_at: string; completed_at: string | null; score: number | null; answers: unknown; time_spent_minutes: number | null };
  robot_designs: Owned & { name: string; description: string; dh_parameters: unknown; benchmark_results: unknown };
  payments: Owned & Joined & { amount_bdt: number; premium_amount_bdt: number; coffee_amount_bdt: number; bkash_number: string; transaction_id: string; status: "pending" | "approved" | "rejected"; rejection_reason: string | null; submitted_at: string; reviewed_at: string | null; reviewed_by: string | null; plan: string };
  memberships: Owned & Joined & { plan: string; started_at: string; expires_at: string; is_active: boolean; payment_reference: string | null };
  reviews: Owned & Joined & { rating: number; text: string | null; is_verified: boolean; is_approved: boolean };
  feedback: { id: string; user_id: string | null; name: string; email: string; message: string; category: "bug" | "feature" | "general"; created_at: string };
  test_submissions: Owned & { tutorial_number: number; answers: unknown; score: number | null; submitted_at: string };
}
export type Table = keyof Tables;
