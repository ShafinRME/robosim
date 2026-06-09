/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect, useRef } from "react";
import { RobotConfig } from "@/types/robot";
import { analyzeJacobian, JacobianAnalysis } from "@/lib/jacobianAnalyzer";

// ─── Props ────────────────────────────────────────────────────────────────────

interface JacobianPanelProps {
  config: RobotConfig;
  anglesDeg: number[];
}

// ─── Joint colors ─────────────────────────────────────────────────────────────

const JOINT_COLORS = [
  "#7F77DD",
  "#1D9E75",
  "#D85A30",
  "#378ADD",
  "#FBBF24",
  "#EF4444",
];

// ─── Default analysis ─────────────────────────────────────────────────────────

function makeDefault(n: number): JacobianAnalysis {
  return {
    J: Array.from({ length: n }, () => [0, 0, 0]),
    columnMagnitudes: new Array(n).fill(0),
    manipulability: 0,
    conditionNumber: 999,
    rank: 0,
    isFullRank: false,
  };
}

// ─── Cell Component ───────────────────────────────────────────────────────────

function MatrixCell({ value, maxVal }: { value: number; maxVal: number }) {
  const normalized = maxVal > 1e-6 ? Math.abs(value) / maxVal : 0;
  const isPositive = value >= 0;

  const baseColor = isPositive ? "59,130,246" : "239,68,68"; // blue or red
  const alpha = 0.08 + normalized * 0.35;
  const textOpacity = 0.3 + normalized * 0.7;

  return (
    <div
      style={{
        padding: "5px 4px",
        borderRadius: 5,
        background: `rgba(${baseColor},${alpha.toFixed(2)})`,
        border: `1px solid rgba(${baseColor},${(alpha * 1.5).toFixed(2)})`,
        textAlign: "center",
        fontFamily: "monospace",
        fontSize: 9,
        color: `rgba(255,255,255,${textOpacity.toFixed(2)})`,
        transition: "all 0.15s ease",
        minWidth: 0,
      }}
    >
      {value >= 0 ? "+" : ""}
      {value.toFixed(2)}
    </div>
  );
}

// ─── Metric Badge ─────────────────────────────────────────────────────────────

function MetricBadge({
  label,
  value,
  color,
  subtitle,
}: {
  label: string;
  value: string;
  color: string;
  subtitle?: string;
}) {
  return (
    <div
      style={{
        flex: 1,
        background: "rgba(255,255,255,0.03)",
        border: `1px solid ${color}22`,
        borderRadius: 10,
        padding: "8px 10px",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontSize: 9,
          color: "#666",
          marginBottom: 4,
          letterSpacing: 0.5,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 13,
          fontWeight: 700,
          color,
          fontFamily: "monospace",
        }}
      >
        {value}
      </div>
      {subtitle && (
        <div style={{ fontSize: 8, color: "#444", marginTop: 2 }}>
          {subtitle}
        </div>
      )}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function JacobianPanel({
  config,
  anglesDeg,
}: JacobianPanelProps) {
  const n = config.joints.length;
  const [analysis, setAnalysis] = useState<JacobianAnalysis>(makeDefault(n));
  const anglesRef = useRef(anglesDeg);
  const configRef = useRef(config);

  useEffect(() => {
    anglesRef.current = anglesDeg;
  }, [anglesDeg]);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  // Reset on robot switch
  useEffect(() => {
    setAnalysis(makeDefault(config.joints.length));
  }, [config.id, config.joints.length]);

  // Live update — 100ms throttle
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const result = analyzeJacobian(configRef.current, anglesRef.current);
        setAnalysis(result);
      } catch {
        // silently ignore
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // Find max absolute value for normalization
  const maxVal = Math.max(
    ...analysis.J.flatMap((col) => col.map(Math.abs)),
    1e-6,
  );

  const rankColor =
    analysis.rank === 3
      ? "#1D9E75"
      : analysis.rank === 2
        ? "#FBBF24"
        : "#EF4444";

  const condColor =
    analysis.conditionNumber < 10
      ? "#1D9E75"
      : analysis.conditionNumber < 100
        ? "#FBBF24"
        : "#EF4444";

  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* ── Metric badges ── */}
      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        <MetricBadge
          label="Manipulability"
          value={analysis.manipulability.toFixed(3)}
          color="#7F77DD"
          subtitle="w = √det(JJᵀ)"
        />
        <MetricBadge
          label="Condition κ"
          value={
            analysis.conditionNumber >= 999
              ? "∞"
              : analysis.conditionNumber.toFixed(1)
          }
          color={condColor}
          subtitle="σ_max / σ_min"
        />
        <MetricBadge
          label="Rank"
          value={`${analysis.rank} / 3`}
          color={rankColor}
          subtitle={analysis.isFullRank ? "Full rank" : "Rank deficient"}
        />
      </div>

      {/* ── Matrix label ── */}
      <div
        style={{
          fontSize: 10,
          color: "#666",
          letterSpacing: 1,
          textTransform: "uppercase",
          marginBottom: 8,
        }}
      >
        Jacobian Matrix J ∈ ℝ³ˣ{n}
      </div>

      {/* ── Row labels + Matrix grid ── */}
      <div style={{ display: "flex", gap: 6, alignItems: "stretch" }}>
        {/* Row labels */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-around",
            gap: 4,
          }}
        >
          {["vx", "vy", "vz"].map((label) => (
            <div
              key={label}
              style={{
                fontSize: 9,
                color: "#555",
                fontFamily: "monospace",
                fontStyle: "italic",
                width: 18,
                textAlign: "right",
                paddingTop: 5,
              }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Matrix cells */}
        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: `repeat(${n}, 1fr)`,
            gap: 3,
          }}
        >
          {/* Row 0 — vx */}
          {analysis.J.map((col, j) => (
            <MatrixCell key={`0-${j}`} value={col[0]} maxVal={maxVal} />
          ))}
          {/* Row 1 — vy */}
          {analysis.J.map((col, j) => (
            <MatrixCell key={`1-${j}`} value={col[1]} maxVal={maxVal} />
          ))}
          {/* Row 2 — vz */}
          {analysis.J.map((col, j) => (
            <MatrixCell key={`2-${j}`} value={col[2]} maxVal={maxVal} />
          ))}
        </div>
      </div>

      {/* ── Column labels (J1...Jn) ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `24px repeat(${n}, 1fr)`,
          gap: 3,
          marginTop: 4,
          paddingLeft: 0,
        }}
      >
        <div />
        {Array.from({ length: n }, (_, j) => (
          <div
            key={j}
            style={{
              textAlign: "center",
              fontSize: 9,
              color: JOINT_COLORS[j] ?? "#fff",
              fontWeight: 600,
            }}
          >
            J{j + 1}
          </div>
        ))}
      </div>

      {/* ── Column magnitudes ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `24px repeat(${n}, 1fr)`,
          gap: 3,
          marginTop: 2,
        }}
      >
        <div
          style={{
            fontSize: 8,
            color: "#444",
            fontFamily: "monospace",
            writingMode: "horizontal-tb",
            display: "flex",
            alignItems: "center",
          }}
        >
          ‖Jᵢ‖
        </div>
        {analysis.columnMagnitudes.map((mag, j) => (
          <div
            key={j}
            style={{
              textAlign: "center",
              fontSize: 8,
              color: "#555",
              fontFamily: "monospace",
              padding: "2px 0",
            }}
          >
            {mag.toFixed(2)}
          </div>
        ))}
      </div>

      {/* ── Legend ── */}
      <div
        style={{
          marginTop: 12,
          display: "flex",
          gap: 12,
          justifyContent: "center",
        }}
      >
        {[
          { color: "59,130,246", label: "Positive" },
          { color: "239,68,68", label: "Negative" },
        ].map(({ color, label }) => (
          <div
            key={label}
            style={{ display: "flex", alignItems: "center", gap: 5 }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 3,
                background: `rgba(${color},0.35)`,
                border: `1px solid rgba(${color},0.5)`,
              }}
            />
            <span style={{ fontSize: 9, color: "#555" }}>{label}</span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div
            style={{
              width: 28,
              height: 12,
              borderRadius: 3,
              background:
                "linear-gradient(90deg, rgba(59,130,246,0.1), rgba(59,130,246,0.45))",
              border: "1px solid rgba(59,130,246,0.3)",
            }}
          />
          <span style={{ fontSize: 9, color: "#555" }}>Magnitude</span>
        </div>
      </div>
    </div>
  );
}
