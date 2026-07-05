import Link from "next/link";

export default function PaymentSuccessPage() {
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
      <div
        style={{
          width: "100%",
          maxWidth: 480,
          background: "rgba(29,158,117,0.06)",
          border: "1px solid rgba(29,158,117,0.25)",
          borderRadius: 20,
          padding: "40px 36px",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
        <h2
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: "#fff",
            marginBottom: 12,
          }}
        >
          Payment Submitted!
        </h2>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            lineHeight: 1.7,
            marginBottom: 24,
          }}
        >
          Your transaction has been received and is pending admin verification.
          You`&apos;`ll get premium access within 24 hours once approved.
        </p>

        <div
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 12,
            padding: "16px",
            marginBottom: 24,
            fontSize: 13,
            color: "rgba(255,255,255,0.4)",
            lineHeight: 1.7,
            textAlign: "left",
          }}
        >
          <div style={{ marginBottom: 6 }}>✓ Transaction ID recorded</div>
          <div style={{ marginBottom: 6 }}>✓ bKash number saved</div>
          <div>⏳ Awaiting admin approval</div>
        </div>

        <Link
          href="/dashboard"
          style={{
            display: "block",
            padding: "12px 0",
            borderRadius: 10,
            background: "linear-gradient(135deg, #7F77DD, #378ADD)",
            color: "#fff",
            fontSize: 14,
            fontWeight: 700,
            textDecoration: "none",
            marginBottom: 12,
          }}
        >
          Back to Dashboard
        </Link>
        <Link
          href="/simulation"
          style={{
            display: "block",
            padding: "12px 0",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.12)",
            background: "rgba(255,255,255,0.03)",
            color: "rgba(255,255,255,0.6)",
            fontSize: 14,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Continue Simulating (Free)
        </Link>
      </div>
    </div>
  );
}
