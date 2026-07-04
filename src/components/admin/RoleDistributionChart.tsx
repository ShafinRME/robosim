"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface RoleDistributionChartProps {
  data: { role: string; count: number }[];
}

const ROLE_COLORS: Record<string, string> = {
  normal: "#7F77DD",
  premium: "#FBBF24",
  admin: "#D85A30",
};

export default function RoleDistributionChart({
  data,
}: RoleDistributionChartProps) {
  const chartData = data.map((d) => ({
    name: d.role.charAt(0).toUpperCase() + d.role.slice(1),
    value: d.count,
    role: d.role,
  }));

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <h3
        style={{
          fontSize: 15,
          fontWeight: 700,
          color: "#fff",
          margin: "0 0 20px",
        }}
      >
        👥 User Role Distribution
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            paddingAngle={3}
          >
            {chartData.map((entry) => (
              <Cell
                key={entry.role}
                fill={ROLE_COLORS[entry.role] ?? "#7F77DD"}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: "rgba(10,10,10,0.95)",
              border: "1px solid rgba(127,119,221,0.3)",
              borderRadius: 10,
              fontSize: 12,
            }}
          />
          <Legend
            formatter={(value: string) => (
              <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 12 }}>
                {value}
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
