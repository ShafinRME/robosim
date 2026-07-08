import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email/send";
import { expiryWarningEmailTemplate } from "@/lib/email/templates";

// Vercel Cron hits this once daily. Warns premium users whose membership
// expires in exactly 3 days, using a 24-hour window so each user only
// falls into the query once — avoids needing a "warning_sent" DB column.
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
  );

  const now = Date.now();
  const windowStart = new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(now + 4 * 24 * 60 * 60 * 1000).toISOString();

  const { data: expiringMemberships, error } = await admin
    .from("memberships")
    .select("user_id, expires_at, profiles ( email, first_name )")
    .eq("is_active", true)
    .gte("expires_at", windowStart)
    .lt("expires_at", windowEnd);

  if (error) {
    console.error("[CRON] Failed to query expiring memberships:", error);
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }

  interface MembershipRow {
    user_id: string;
    expires_at: string;
    profiles: { email: string; first_name: string } | null;
  }

  const rows = (expiringMemberships ?? []) as unknown as MembershipRow[];

  let sent = 0;
  let failed = 0;

  for (const row of rows) {
    if (!row.profiles?.email) {
      failed++;
      continue;
    }

    const result = await sendEmail({
      to: row.profiles.email,
      ...expiryWarningEmailTemplate({
        firstName: row.profiles.first_name ?? "there",
        expiresAt: row.expires_at,
      }),
    });

    if (result.success) sent++;
    else failed++;
  }

  return NextResponse.json({ success: true, sent, failed, total: rows.length });
}
