"use client";
import { useState } from "react";
import { RobotConfig } from "@/types/robot";
import { IKState } from "@/hooks/useIKSolver";

// ─── Types ────────────────────────────────────────────────────────────────────

interface IKPanelProps {
  config: RobotConfig;
  currentAngles: number[];
  ikState: IKState;
  showWorkspace: boolean;
  onToggleWorkspace: () => void;
  onSolve: () => void;
  onStop: () => void;
  onReset: () => void;
  onPositionChange: (axis: "x" | "y" | "z", value: number) => void;
  onRotationChange: (axis: "x" | "y" | "z", value: number) => void;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface AxisInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  color: string;
  onChange: (v: number) => void;
}

function AxisInput({
  label,
  value,
  min,
  max,
  step,
  unit,
  color,
  onChange,
}: AxisInputProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.08em",
            color: color,
            textTransform: "uppercase",
          }}
        >
          {label}
        </span>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <input
            type="number"
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
            style={{
              width: "64px",
              padding: "2px 6px",
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "6px",
              color: "#fff",
              fontSize: "12px",
              textAlign: "right",
              outline: "none",
            }}
          />
          <span
            style={{
              fontSize: "10px",
              color: "rgba(255,255,255,0.35)",
              minWidth: "20px",
            }}
          >
            {unit}
          </span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{
          width: "100%",
          accentColor: color,
          height: "3px",
          cursor: "pointer",
        }}
      />
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({
  isRunning,
  isSolved,
  hasFailed,
}: {
  isRunning: boolean;
  isSolved: boolean;
  hasFailed: boolean;
}) {
  const config = isRunning
    ? {
        label: "Solving…",
        bg: "rgba(251,191,36,0.15)",
        color: "#FBBf24",
        dot: "#FBBf24",
      }
    : isSolved
      ? {
          label: "Converged",
          bg: "rgba(34,197,94,0.15)",
          color: "#22C55E",
          dot: "#22C55E",
        }
      : hasFailed
        ? {
            label: "No Solution",
            bg: "rgba(239,68,68,0.15)",
            color: "#EF4444",
            dot: "#EF4444",
          }
        : {
            label: "Ready",
            bg: "rgba(127,119,221,0.15)",
            color: "#7F77DD",
            dot: "#7F77DD",
          };

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "3px 10px",
        borderRadius: "999px",
        background: config.bg,
        border: `1px solid ${config.color}33`,
      }}
    >
      <div
        style={{
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          background: config.dot,
          boxShadow: `0 0 6px ${config.dot}`,
          animation: isRunning ? "pulse 1s infinite" : "none",
        }}
      />
      <span style={{ fontSize: "11px", fontWeight: 600, color: config.color }}>
        {config.label}
      </span>
    </div>
  );
}

// ─── Error Meter ──────────────────────────────────────────────────────────────

function ErrorMeter({
  label,
  value,
  maxVal,
  color,
}: {
  label: string;
  value: number;
  maxVal: number;
  color: string;
}) {
  const pct = Math.min((value / maxVal) * 100, 100);
  const good = value < maxVal * 0.1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span
          style={{
            fontSize: "10px",
            color: "rgba(255,255,255,0.4)",
            letterSpacing: "0.06em",
          }}
        >
          {label}
        </span>
        <span
          style={{
            fontSize: "10px",
            fontWeight: 600,
            color: good ? "#22C55E" : color,
          }}
        >
          {value.toFixed(4)}
        </span>
      </div>
      <div
        style={{
          height: "3px",
          borderRadius: "2px",
          background: "rgba(255,255,255,0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: good ? "#22C55E" : color,
            borderRadius: "2px",
            transition: "width 0.3s ease, background 0.3s ease",
          }}
        />
      </div>
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function IKPanel({
  config,
  currentAngles,
  showWorkspace,
  onToggleWorkspace,
  ikState,
  onSolve,
  onStop,
  onReset,
  onPositionChange,
  onRotationChange,
}: IKPanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const posAxes = [
    { key: "x" as const, color: "#EF4444", min: -3, max: 3, step: 0.01 },
    { key: "y" as const, color: "#22C55E", min: -3, max: 3, step: 0.01 },
    { key: "z" as const, color: "#3B82F6", min: -0.5, max: 4, step: 0.01 },
  ];

  const rotAxes = [
    { key: "x" as const, color: "#F97316", min: -180, max: 180, step: 0.5 },
    { key: "y" as const, color: "#A855F7", min: -180, max: 180, step: 0.5 },
    { key: "z" as const, color: "#06B6D4", min: -180, max: 180, step: 0.5 },
  ];

  return (
    <>
      {/* Pulse animation keyframes */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes ikGlow {
          0%, 100% { box-shadow: 0 0 20px rgba(127,119,221,0.15); }
          50%       { box-shadow: 0 0 32px rgba(127,119,221,0.30); }
        }
      `}</style>

      <div
        style={{
          position: "absolute",
          bottom: "24px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "min(520px, calc(100vw - 48px))",
          background: "rgba(10,10,10,0.82)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          border: "1px solid rgba(127,119,221,0.25)",
          borderRadius: "16px",
          padding: isCollapsed ? "14px 20px" : "20px",
          zIndex: 30,
          animation: "ikGlow 3s ease-in-out infinite",
          transition: "all 0.3s ease",
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: isCollapsed ? 0 : "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {/* IK icon */}
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "rgba(127,119,221,0.2)",
                border: "1px solid rgba(127,119,221,0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#7F77DD"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path
                  d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83
                         M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"
                />
              </svg>
            </div>
            <div>
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#fff",
                  letterSpacing: "0.04em",
                }}
              >
                Inverse Kinematics
              </div>
              <div
                style={{ fontSize: "10px", color: "rgba(255,255,255,0.35)" }}
              >
                Jacobian Pseudo-Inverse · DLS
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <StatusBadge
              isRunning={ikState.isRunning}
              isSolved={ikState.isSolved}
              hasFailed={ikState.hasFailed}
            />
            {/* Collapse toggle */}
            <button
              onClick={() => setIsCollapsed((v) => !v)}
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "6px",
                color: "rgba(255,255,255,0.5)",
                width: "26px",
                height: "26px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "14px",
                transition: "all 0.2s",
              }}
            >
              {isCollapsed ? "▲" : "▼"}
            </button>
          </div>
        </div>

        {/* ── Body (collapsible) ── */}
        {!isCollapsed && (
          <>
            {/* ── Position + Rotation inputs side by side ── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "14px",
                marginBottom: "14px",
              }}
            >
              {/* Position */}
              <div
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: "10px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "rgba(255,255,255,0.4)",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    marginBottom: "2px",
                  }}
                >
                  Target Position
                </div>
                {posAxes.map(({ key, color, min, max, step }) => (
                  <AxisInput
                    key={key}
                    label={key.toUpperCase()}
                    value={ikState.targetPosition[key]}
                    min={min}
                    max={max}
                    step={step}
                    unit="m"
                    color={color}
                    onChange={(v) => onPositionChange(key, v)}
                  />
                ))}
              </div>

              {/* Rotation */}
              <div
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: "10px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "rgba(255,255,255,0.4)",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    marginBottom: "2px",
                  }}
                >
                  Target Rotation
                  <span
                    style={{
                      marginLeft: "6px",
                      fontSize: "9px",
                      color: "rgba(29,158,117,0.9)",
                      fontWeight: 600,
                      textTransform: "none",
                      letterSpacing: 0,
                    }}
                  >
                    ✓ Active
                  </span>
                </div>
                {rotAxes.map(({ key, color, min, max, step }, idx) => (
                  <AxisInput
                    key={key}
                    label={["ROLL", "PITCH", "YAW"][idx]}
                    value={ikState.targetRotation[key]}
                    min={min}
                    max={max}
                    step={step}
                    unit="°"
                    color={color}
                    onChange={(v) => onRotationChange(key, v)}
                  />
                ))}
              </div>
            </div>

            {/* ── Error meters ── */}
            {(ikState.isSolved || ikState.hasFailed) && (
              <div
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: "10px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  marginBottom: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "2px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "rgba(255,255,255,0.4)",
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                    }}
                  >
                    Convergence Report
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      color: "rgba(255,255,255,0.3)",
                    }}
                  >
                    {ikState.iterations} iterations
                  </span>
                </div>
                <ErrorMeter
                  label="POSITION ERROR"
                  value={ikState.positionError}
                  maxVal={0.25}
                  color="#FBBf24"
                />
                <ErrorMeter
                  label="ORIENTATION ERROR"
                  value={ikState.orientationError}
                  maxVal={95}
                  color="#F97316"
                />
              </div>
            )}

            {/* ── Action buttons ── */}
            <div style={{ display: "flex", gap: "8px" }}>
              {/* Solve */}
              <button
                onClick={onSolve}
                disabled={ikState.isRunning}
                style={{
                  flex: 1,
                  padding: "10px",
                  background: ikState.isRunning
                    ? "rgba(127,119,221,0.1)"
                    : "rgba(127,119,221,0.85)",
                  border: "1px solid rgba(127,119,221,0.6)",
                  borderRadius: "10px",
                  color: ikState.isRunning ? "rgba(255,255,255,0.4)" : "#fff",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: ikState.isRunning ? "not-allowed" : "pointer",
                  letterSpacing: "0.04em",
                  transition: "all 0.2s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                >
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                {ikState.isRunning ? "Solving…" : "Solve IK"}
              </button>

              {/* Stop */}
              {ikState.isRunning && (
                <button
                  onClick={onStop}
                  style={{
                    padding: "10px 16px",
                    background: "rgba(239,68,68,0.15)",
                    border: "1px solid rgba(239,68,68,0.4)",
                    borderRadius: "10px",
                    color: "#EF4444",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  ■ Stop
                </button>
              )}

              {/* Reset */}
              <button
                onClick={onReset}
                disabled={ikState.isRunning}
                style={{
                  padding: "10px 16px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "10px",
                  color: "rgba(255,255,255,0.5)",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: ikState.isRunning ? "not-allowed" : "pointer",
                  transition: "all 0.2s",
                }}
              >
                ↺
              </button>
              {/* Workspace toggle */}
              <button
                onClick={onToggleWorkspace}
                title="Toggle workspace visualizer"
                style={{
                  padding: "10px 14px",
                  background: showWorkspace
                    ? "rgba(127,119,221,0.3)"
                    : "rgba(255,255,255,0.05)",
                  border: showWorkspace
                    ? "1px solid rgba(127,119,221,0.6)"
                    : "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "10px",
                  color: showWorkspace ? "#7F77DD" : "rgba(255,255,255,0.5)",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                ◎
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
