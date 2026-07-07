import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PaymentForm from "@/components/payment/PaymentForm";

export default async function PaymentPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login?redirect=/payment");

  // Check if already premium — no point showing payment page
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, first_name")
    .eq("id", user.id)
    .single();

  if (profile?.role === "admin") redirect("/dashboard/admin");

  // Premium users are allowed here now — this is the renewal entry point.
  // Fetch their current active membership (if any) so PaymentForm can show
  // renewal framing + expiry preview instead of first-time upgrade copy.
  let isRenewal = false;
  let currentExpiresAt: string | null = null;

  if (profile?.role === "premium") {
    const { data: activeMembership } = await supabase
      .from("memberships")
      .select("expires_at")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("expires_at", { ascending: false })
      .limit(1)
      .single();

    // Only treat as a renewal if an active membership row actually exists —
    // guards against the edge case where role='premium' but the membership
    // row is missing/inactive (data-integrity drift), which would otherwise
    // send isRenewal=true with a null expiry date down to PaymentForm.
    isRenewal = !!activeMembership?.expires_at;
    currentExpiresAt = activeMembership?.expires_at ?? null;
  }

  // Check for already pending payment — prevent duplicate submissions
  // (applies to both first-time and renewal payments)
  const { data: pendingPayment } = await supabase
    .from("payments")
    .select("id, submitted_at, status")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .single();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0a0a0a",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
      }}
    >
      {/* Logo */}
      <a
        href="/landing"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          textDecoration: "none",
          marginBottom: 32,
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: "linear-gradient(135deg, #7F77DD, #378ADD)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
          }}
        >
          🦾
        </div>
        <span style={{ fontSize: 20, fontWeight: 800, color: "#fff" }}>
          RoboSim
        </span>
      </a>

      <PaymentForm
        firstName={profile?.first_name ?? "there"}
        hasPendingPayment={!!pendingPayment}
        pendingSubmittedAt={pendingPayment?.submitted_at ?? null}
        isRenewal={isRenewal}
        currentExpiresAt={currentExpiresAt}
      />
    </div>
  );
}
