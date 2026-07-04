import "server-only";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export interface AdminGuardResult {
  authorized: boolean;
  userId?: string;
  error?: string;
}

/**
 * Single chokepoint for verifying admin access in Server Actions.
 * Always re-checks against the DB (never trusts JWT/client state).
 * Every admin-only action must call this FIRST, before touching any data.
 */
export async function requireAdmin(): Promise<AdminGuardResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { authorized: false, error: "Not authenticated" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { authorized: false, error: "Admin access required" };
  }

  return { authorized: true, userId: user.id };
}

/**
 * Returns a Supabase client using the SECRET KEY — bypasses RLS entirely.
 * Only ever call this AFTER requireAdmin() has confirmed authorization.
 * Never expose this client or its results directly without that check first.
 */
export function getServiceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
  );
}
