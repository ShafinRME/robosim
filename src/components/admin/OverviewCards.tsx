import type { AdminOverviewStats } from "@/app/actions/admin";

const CARDS = (stats: AdminOverviewStats) => [
  {
    label: "Total Users",
    value: stats.totalUsers.toLocaleString(),
    icon: "👥",
    color: "#7F77DD",
  },
  {
    label: "Premium Users",
    value: stats.premiumUsers.toLocaleString(),
    icon: "⭐",
    color: "#FBBF24",
  },
  {
    label: "Active Sessions",
    value: stats.activeSessions.toLocaleString(),
    icon: "🟢",
    color: "#1D9E75",
  },
  {
    label: "Tutorial Completions",
    value: stats.totalTutorialCompletions.toLocaleString(),
    icon: "🏆",
    color: "#378ADD",
  },
  {
    label: "Revenue (BDT)",
    value: `৳${stats.totalRevenue.toLocaleString()}`,
    icon: "💰",
    color: "#D85A30",
  },
];

export default function OverviewCards({
  stats,
}: {
  stats: AdminOverviewStats;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: 16,
      }}
    >
      {CARDS(stats).map((card) => (
        <div
          key={card.label}
          style={{
            background: `${card.color}08`,
            border: `1px solid ${card.color}25`,
            borderRadius: 14,
            padding: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 10,
            }}
          >
            <span style={{ fontSize: 16 }}>{card.icon}</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "rgba(255,255,255,0.45)",
                letterSpacing: 0.5,
                textTransform: "uppercase",
              }}
            >
              {card.label}
            </span>
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 800,
              color: card.color,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {card.value}
          </div>
        </div>
      ))}
    </div>
  );
}
