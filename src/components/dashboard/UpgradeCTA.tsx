import Link from "next/link";

export default function UpgradeCTA() {
  return (
    <div
      style={{
        background:
          "linear-gradient(135deg, rgba(127,119,221,0.1), rgba(55,138,221,0.08))",
        border: "1px solid rgba(127,119,221,0.3)",
        borderRadius: 16,
        padding: "24px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -40,
          right: -40,
          width: 140,
          height: 140,
          borderRadius: "50%",
          background:
            "radial-gradient(ellipse, rgba(127,119,221,0.15) 0%, transparent 70%)",
        }}
      />
      <h3
        style={{
          fontSize: 15,
          fontWeight: 700,
          color: "#fff",
          margin: "0 0 8px",
        }}
      >
        ⭐ Go Premium
      </h3>
      <p
        style={{
          fontSize: 12,
          color: "rgba(255,255,255,0.5)",
          lineHeight: 1.6,
          marginBottom: 16,
        }}
      >
        Unlimited simulation time, all 10 tutorials, data export, and a
        completion certificate — ৳300/month.
      </p>
      <Link
        href="/landing#pricing"
        style={{
          display: "inline-block",
          padding: "9px 20px",
          borderRadius: 9,
          background: "linear-gradient(135deg, #7F77DD, #378ADD)",
          color: "#fff",
          fontSize: 13,
          fontWeight: 700,
          textDecoration: "none",
        }}
      >
        Upgrade Now
      </Link>
    </div>
  );
}
