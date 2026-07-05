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

  if (profile?.role === "premium") redirect("/dashboard/premium");
  if (profile?.role === "admin") redirect("/dashboard/admin");

  // Check for already pending payment — prevent duplicate submissions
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
      />
    </div>
  );
}
