"use client";

import { useState } from "react";
import { useDraggable } from "@/hooks/useDraggable";
import { PerformanceResult } from "@/lib/performanceMonitor";

// ─── Joint colors ─────────────────────────────────────────────────────────────

const JOINT_COLORS = [
  "#7F77DD",
  "#1D9E75",
  "#D85A30",
  "#378ADD",
  "#FBBF24",
  "#EF4444",
];

// ─── Props ────────────────────────────────────────────────────────────────────

interface PerformancePanelProps {
  result: PerformanceResult;
  jointNames: string[];
  onReset: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

function getRatingColor(rating: string): string {
  switch (rating) {
    case "Excellent":
      return "#1D9E75";
    case "Good":
      return "#7F77DD";
    case "Fair":
      return "#FBBF24";
    case "Poor":
      return "#EF4444";
    default:
      return "#888";
  }
}

// ─── Section Header ───────────────────────────────────────────────────────────

function SectionHeader({ label }: { label: string }) {
  return (
    <div
      style={{
        fontSize: 9,
        fontWeight: 700,
        color: "#444",
        letterSpacing: 1.5,
        textTransform: "uppercase",
        marginBottom: 8,
        marginTop: 12,
        paddingBottom: 4,
        borderBottom: "1px solid rgba(255,255,255,0.04)",
      }}
    >
      {label}
    </div>
  );
}

// ─── Stat Row ─────────────────────────────────────────────────────────────────

function StatRow({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 5,
      }}
    >
      <span style={{ fontSize: 10, color: "#555" }}>{label}</span>
      <span
        style={{
          fontSize: 10,
          fontFamily: "monospace",
          color: color ?? "#ccc",
          fontWeight: 600,
        }}
      >
        {value}
      </span>
    </div>
  );
}

// ─── Mini Bar ─────────────────────────────────────────────────────────────────

function MiniBar({
  pct,
  color,
  height = 6,
}: {
  pct: number;
  color: string;
  height?: number;
}) {
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.06)",
        borderRadius: 4,
        height,
        overflow: "hidden",
        flex: 1,
      }}
    >
      <div
        style={{
          width: `${Math.min(100, Math.max(0, pct))}%`,
          height: "100%",
          background: color,
          borderRadius: 4,
          transition: "width 0.2s ease",
        }}
      />
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function PerformancePanel({
  result,
  jointNames,
  onReset,
}: PerformancePanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { pos, onMouseDown } = useDraggable({
    x: typeof window !== "undefined" ? window.innerWidth - 340 : 100,
    y: 500,
  });

  const {
    cycleTime,
    utilization,
    smoothness,
    sessionDurationMs,
    totalAnglesTraveled,
  } = result;
  const ratingColor = getRatingColor(smoothness.rating);

  return (
    <div
      style={{
        position: "fixed",
        left: pos.x,
        top: pos.y,
        zIndex: 50,
        width: 300,
        background: "rgba(10,10,10,0.82)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(127,119,221,0.2)",
        borderRadius: 16,
        padding: "14px 16px",
        userSelect: "none",
      }}
    >
      {/* Header */}
      <div
        onMouseDown={onMouseDown}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: collapsed ? 0 : 4,
          cursor: "grab",
        }}
      >
        <span
          style={{
            color: "#fff",
            fontWeight: 700,
            fontSize: 13,
            letterSpacing: 1,
          }}
        >
          📊 PERFORMANCE
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onReset}
            style={{
              fontSize: 10,
              padding: "3px 8px",
              borderRadius: 6,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(255,255,255,0.05)",
              color: "#666",
              cursor: "pointer",
            }}
          >
            ↺ Reset
          </button>
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setCollapsed((v) => !v)}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 4,
              color: "rgba(255,255,255,0.5)",
              width: 22,
              height: 22,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              flexShrink: 0,
            }}
          >
            {collapsed ? "▼" : "▲"}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Session Info */}
          <SectionHeader label="Session" />
          <StatRow label="Duration" value={formatDuration(sessionDurationMs)} />
          <StatRow
            label="Cycles completed"
            value={cycleTime.cycleCount.toString()}
            color="#7F77DD"
          />

          {/* Cycle Time */}
          {cycleTime.cycleCount > 0 && (
            <>
              <SectionHeader label="Cycle Time" />
              <StatRow
                label="Last"
                value={`${cycleTime.lastCycleMs.toFixed(0)}ms`}
              />
              <StatRow
                label="Min / Avg / Max"
                value={`${cycleTime.minCycleMs.toFixed(0)} / ${cycleTime.avgCycleMs.toFixed(0)} / ${cycleTime.maxCycleMs.toFixed(0)}ms`}
                color="#FBBF24"
              />
            </>
          )}

          {/* Motion Smoothness */}
          <SectionHeader label="Motion Smoothness" />
          <div style={{ marginBottom: 8 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 4,
              }}
            >
              <span style={{ fontSize: 10, color: "#555" }}>Score</span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: ratingColor,
                  fontFamily: "monospace",
                }}
              >
                {smoothness.smoothnessScore.toFixed(1)} — {smoothness.rating}
              </span>
            </div>
            <MiniBar
              pct={smoothness.smoothnessScore}
              color={ratingColor}
              height={8}
            />
          </div>

          {/* Joint Utilization */}
          <SectionHeader label="Joint Utilization" />
          {utilization.utilizationPct.map((pct, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 5,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  color: JOINT_COLORS[i] ?? "#fff",
                  fontWeight: 600,
                  width: 24,
                  flexShrink: 0,
                }}
              >
                J{i + 1}
              </span>
              <MiniBar pct={pct} color={JOINT_COLORS[i] ?? "#7F77DD"} />
              <span
                style={{
                  fontSize: 9,
                  color: "#444",
                  fontFamily: "monospace",
                  width: 36,
                  textAlign: "right",
                  flexShrink: 0,
                }}
              >
                {pct.toFixed(0)}%
              </span>
            </div>
          ))}

          {/* Total Travel */}
          <SectionHeader label="Total Angles Traveled" />
          {totalAnglesTraveled.map((deg, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 4,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  color: JOINT_COLORS[i] ?? "#fff",
                  fontWeight: 600,
                }}
              >
                {jointNames[i]?.split(" ")[0] ?? `J${i + 1}`}
              </span>
              <span
                style={{
                  fontSize: 10,
                  color: "#555",
                  fontFamily: "monospace",
                }}
              >
                {deg.toFixed(0)}°
              </span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
