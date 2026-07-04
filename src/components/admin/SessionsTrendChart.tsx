"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface SessionsTrendChartProps {
  data: { date: string; count: number }[];
}

export default function SessionsTrendChart({ data }: SessionsTrendChartProps) {
  const chartData = data.map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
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
        📈 Sessions — Last 30 Days
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="sessionsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7F77DD" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#7F77DD" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(255,255,255,0.05)"
          />
          <XAxis
            dataKey="label"
            stroke="rgba(255,255,255,0.3)"
            fontSize={11}
            tickLine={false}
            interval={4}
          />
          <YAxis
            stroke="rgba(255,255,255,0.3)"
            fontSize={11}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(10,10,10,0.95)",
              border: "1px solid rgba(127,119,221,0.3)",
              borderRadius: 10,
              fontSize: 12,
            }}
            labelStyle={{ color: "#fff" }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#7F77DD"
            strokeWidth={2}
            fill="url(#sessionsFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
