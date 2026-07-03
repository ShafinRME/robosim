interface PremiumUsageCardProps {
  totalSessions: number;
  totalMinutes: number;
}

export default function PremiumUsageCard({
  totalSessions,
  totalMinutes,
}: PremiumUsageCardProps) {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  return (
    <div
      style={{
        background: "rgba(251,191,36,0.05)",
        border: "1px solid rgba(251,191,36,0.2)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <span style={{ fontSize: 20 }}>♾️</span>
        <h3
          style={{ fontSize: 15, fontWeight: 700, color: "#FBBF24", margin: 0 }}
        >
          Unlimited Usage
        </h3>
      </div>

      <div style={{ display: "flex", gap: 24, marginBottom: 8 }}>
        <div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 800,
              color: "#fff",
              fontVariantNumeric: "tabular-nums",
              lineHeight: 1,
              marginBottom: 4,
            }}
          >
            {totalSessions}
          </div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
            Total Sessions
          </div>
        </div>
        <div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 800,
              color: "#fff",
              fontVariantNumeric: "tabular-nums",
              lineHeight: 1,
              marginBottom: 4,
            }}
          >
            {hours}h {mins}m
          </div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
            Time Simulated
          </div>
        </div>
      </div>

      <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", margin: 0 }}>
        No session limits or cooldowns — simulate as long as you need.
      </p>
    </div>
  );
}
