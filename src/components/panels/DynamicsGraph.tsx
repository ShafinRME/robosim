"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useDraggable } from "@/hooks/useDraggable";
import { MetricType, GraphSample } from "@/lib/graphBuffer";
import { RobotConfig } from "@/types/robot";

// ─── Joint colors matching existing UI conventions ────────────────────────────

const JOINT_COLORS = [
  "#7F77DD", // J1 — purple (UR5 color)
  "#1D9E75", // J2 — green
  "#D85A30", // J3 — orange
  "#378ADD", // J4 — blue
  "#FBBF24", // J5 — amber
  "#EF4444", // J6 — red
];

// ─── Metric display config ────────────────────────────────────────────────────

const METRIC_CONFIG: Record<
  MetricType,
  { label: string; unit: string; limitLine?: number }
> = {
  torque: { label: "Torque", unit: "Nm", limitLine: 150 },
  velocity: { label: "Velocity", unit: "°/s", limitLine: 180 },
  acceleration: { label: "Acceleration", unit: "°/s²", limitLine: 800 },
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface DynamicsGraphProps {
  config: RobotConfig;
  frameCount: number;
  isPaused: boolean;
  onTogglePause: () => void;
  onClear: () => void;
  readMetric: (jointIndex: number, metric: MetricType) => GraphSample[];
  getRange: (metric: MetricType) => { min: number; max: number };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DynamicsGraph({
  config,
  frameCount,
  isPaused,
  onTogglePause,
  onClear,
  readMetric,
  getRange,
}: DynamicsGraphProps) {
  const { pos, onMouseDown } = useDraggable({
    x: typeof window !== "undefined" ? window.innerWidth - 940 : 100,
    y: 120,
  });

  const [activeMetric, setActiveMetric] = useState<MetricType>("torque");
  const [collapsed, setCollapsed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // ─── Draw function ──────────────────────────────────────────────────────

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const PAD = { top: 16, right: 16, bottom: 28, left: 52 };
    const plotW = W - PAD.left - PAD.right;
    const plotH = H - PAD.top - PAD.bottom;

    // Clear
    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = "rgba(10,10,10,0)";
    ctx.fillRect(0, 0, W, H);

    // Get range for active metric
    const { min, max } = getRange(activeMetric);
    const range = max - min || 1;

    // Helper: value → canvas Y
    const toY = (v: number) => PAD.top + plotH - ((v - min) / range) * plotH;

    // Helper: index → canvas X
    const toX = (i: number, total: number) =>
      PAD.left + (i / Math.max(1, total - 1)) * plotW;

    // ── Grid lines ──────────────────────────────────────────────────────
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    const gridLines = 5;
    for (let g = 0; g <= gridLines; g++) {
      const y = PAD.top + (g / gridLines) * plotH;
      ctx.beginPath();
      ctx.moveTo(PAD.left, y);
      ctx.lineTo(PAD.left + plotW, y);
      ctx.stroke();

      // Y axis label
      const val = max - (g / gridLines) * range;
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.font = "9px monospace";
      ctx.textAlign = "right";
      ctx.fillText(val.toFixed(0), PAD.left - 4, y + 3);
    }

    // ── Zero line ────────────────────────────────────────────────────────
    if (min < 0 && max > 0) {
      const zeroY = toY(0);
      ctx.strokeStyle = "rgba(255,255,255,0.15)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(PAD.left, zeroY);
      ctx.lineTo(PAD.left + plotW, zeroY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // ── Limit line ───────────────────────────────────────────────────────
    const limitVal = METRIC_CONFIG[activeMetric].limitLine;
    if (limitVal !== undefined && limitVal >= min && limitVal <= max) {
      const limitY = toY(limitVal);
      ctx.strokeStyle = "rgba(239,68,68,0.4)";
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      ctx.moveTo(PAD.left, limitY);
      ctx.lineTo(PAD.left + plotW, limitY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Limit label
      ctx.fillStyle = "rgba(239,68,68,0.7)";
      ctx.font = "9px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`limit`, PAD.left + plotW - 28, limitY - 3);
    }

    // ── Joint lines ──────────────────────────────────────────────────────
    for (let j = 0; j < config.joints.length; j++) {
      const samples = readMetric(j, activeMetric);
      if (samples.length < 2) continue;

      const color = JOINT_COLORS[j] ?? "#ffffff";
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.lineJoin = "round";
      ctx.beginPath();

      samples.forEach((sample, idx) => {
        const x = toX(idx, samples.length);
        const y = toY(sample.value);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    // ── X axis label ─────────────────────────────────────────────────────
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("← time (200 samples)", PAD.left + plotW / 2, H - 6);

    // ── Y axis unit ───────────────────────────────────────────────────────
    ctx.save();
    ctx.translate(10, PAD.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(METRIC_CONFIG[activeMetric].unit, 0, 0);
    ctx.restore();
  }, [activeMetric, config.joints.length, getRange, readMetric]);

  // Redraw whenever frameCount changes or metric switches
  useEffect(() => {
    draw();
  }, [frameCount, draw]);

  // ─── Render ──────────────────────────────────────────────────────────────

  const metrics: MetricType[] = ["torque", "velocity", "acceleration"];

  return (
    <div
      style={{
        position: "fixed",
        left: pos.x,
        top: pos.y,
        zIndex: 50,
        width: 420,
        background: "rgba(10,10,10,0.82)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(127,119,221,0.25)",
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
          marginBottom: collapsed ? 0 : 10,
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
          📈 DYNAMICS GRAPH
        </span>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            onClick={onTogglePause}
            style={{
              fontSize: 10,
              fontWeight: 600,
              padding: "3px 8px",
              borderRadius: 6,
              border: "1px solid rgba(255,255,255,0.15)",
              background: isPaused
                ? "rgba(251,191,36,0.15)"
                : "rgba(255,255,255,0.05)",
              color: isPaused ? "#FBBF24" : "#aaa",
              cursor: "pointer",
            }}
          >
            {isPaused ? "▶ Resume" : "⏸ Pause"}
          </button>
          <button
            onClick={onClear}
            style={{
              fontSize: 10,
              fontWeight: 600,
              padding: "3px 8px",
              borderRadius: 6,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(255,255,255,0.05)",
              color: "#666",
              cursor: "pointer",
            }}
          >
            ✕ Clear
          </button>
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setCollapsed((v) => !v)}
            style={{
              fontSize: 10,
              fontWeight: 600,
              padding: "3px 8px",
              borderRadius: 6,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(255,255,255,0.05)",
              color: "rgba(255,255,255,0.5)",
              cursor: "pointer",
            }}
          >
            {collapsed ? "▼" : "▲"}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Metric Tabs */}
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            {metrics.map((m) => (
              <button
                key={m}
                onClick={() => setActiveMetric(m)}
                style={{
                  flex: 1,
                  fontSize: 10,
                  fontWeight: 600,
                  padding: "4px 0",
                  borderRadius: 8,
                  border: `1px solid ${
                    activeMetric === m
                      ? "rgba(127,119,221,0.5)"
                      : "rgba(255,255,255,0.08)"
                  }`,
                  background:
                    activeMetric === m
                      ? "rgba(127,119,221,0.15)"
                      : "rgba(255,255,255,0.03)",
                  color: activeMetric === m ? "#7F77DD" : "#555",
                  cursor: "pointer",
                  letterSpacing: 0.5,
                  transition: "all 0.15s ease",
                }}
              >
                {METRIC_CONFIG[m].label}
              </button>
            ))}
          </div>

          {/* Canvas */}
          <canvas
            ref={canvasRef}
            width={388}
            height={180}
            style={{
              width: "100%",
              height: 180,
              borderRadius: 10,
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.06)",
              display: "block",
            }}
          />

          {/* Legend */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px 12px",
              marginTop: 10,
            }}
          >
            {config.joints.map((joint, i) => (
              <div
                key={i}
                style={{ display: "flex", alignItems: "center", gap: 4 }}
              >
                <div
                  style={{
                    width: 16,
                    height: 2,
                    background: JOINT_COLORS[i] ?? "#fff",
                    borderRadius: 1,
                  }}
                />
                <span style={{ fontSize: 9, color: "#555" }}>
                  J{i + 1} {joint.name.split(" ")[0]}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
