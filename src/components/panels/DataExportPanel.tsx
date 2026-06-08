/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect } from "react";
import { useDraggable } from "@/hooks/useDraggable";

// ─── Props ────────────────────────────────────────────────────────────────────

interface DataExportPanelProps {
  isRecording: boolean;
  sampleCount: number;
  maxSamples: number;
  onToggleRecording: () => void;
  onExportAngles: () => void;
  onExportPoses: () => void;
  onExportDynamics: () => void;
  onClear: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DataExportPanel({
  isRecording,
  sampleCount,
  maxSamples,
  onToggleRecording,
  onExportAngles,
  onExportPoses,
  onExportDynamics,
  onClear,
}: DataExportPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { pos, onMouseDown } = useDraggable({
    x: typeof window !== "undefined" ? window.innerWidth - 340 : 100,
    y: 120,
  });

  // Recording duration timer
  const [elapsedSec, setElapsedSec] = useState(0);
  useEffect(() => {
    if (!isRecording) {
      setElapsedSec(0);
      return;
    }
    const interval = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRecording]);

  const progressPct = (sampleCount / maxSamples) * 100;
  const hasData = sampleCount > 0;

  const formatElapsed = (sec: number): string => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <>
      <style>{`
        @keyframes recordPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); }
          50%       { box-shadow: 0 0 0 6px rgba(239,68,68,0); }
        }
      `}</style>

      <div
        style={{
          position: "fixed",
          left: pos.x,
          top: pos.y,
          zIndex: 50,
          width: 280,
          background: "rgba(10,10,10,0.82)",
          backdropFilter: "blur(20px)",
          border: `1px solid ${isRecording ? "rgba(239,68,68,0.4)" : "rgba(127,119,221,0.2)"}`,
          borderRadius: 16,
          padding: "14px 16px",
          userSelect: "none",
          transition: "border-color 0.3s ease",
        }}
      >
        {/* Header */}
        <div
          onMouseDown={onMouseDown}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: collapsed ? 0 : 14,
            cursor: "grab",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                color: "#fff",
                fontWeight: 700,
                fontSize: 13,
                letterSpacing: 1,
              }}
            >
              💾 DATA EXPORT
            </span>
            {isRecording && (
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  color: "#EF4444",
                  background: "rgba(239,68,68,0.15)",
                  border: "1px solid rgba(239,68,68,0.4)",
                  borderRadius: 4,
                  padding: "1px 6px",
                  letterSpacing: 0.5,
                }}
              >
                REC
              </span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {hasData && !isRecording && (
              <button
                onMouseDown={(e) => e.stopPropagation()}
                onClick={onClear}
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
                ✕ Clear
              </button>
            )}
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
            {/* Record Button */}
            <button
              onClick={onToggleRecording}
              style={{
                width: "100%",
                padding: "10px 0",
                borderRadius: 10,
                border: `1px solid ${isRecording ? "rgba(239,68,68,0.6)" : "rgba(255,255,255,0.15)"}`,
                background: isRecording
                  ? "rgba(239,68,68,0.18)"
                  : "rgba(255,255,255,0.06)",
                color: isRecording ? "#EF4444" : "#aaa",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                letterSpacing: 1,
                marginBottom: 12,
                animation: isRecording ? "recordPulse 1.5s infinite" : "none",
                transition: "all 0.2s ease",
              }}
            >
              {isRecording
                ? `⏹ STOP  ${formatElapsed(elapsedSec)}`
                : "⏺ START RECORDING"}
            </button>

            {/* Progress Bar */}
            <div style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 4,
                }}
              >
                <span style={{ fontSize: 10, color: "#555" }}>
                  Samples recorded
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontFamily: "monospace",
                    color: progressPct > 80 ? "#FBBF24" : "#aaa",
                  }}
                >
                  {sampleCount} / {maxSamples}
                </span>
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.06)",
                  borderRadius: 6,
                  height: 6,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${progressPct}%`,
                    height: "100%",
                    background: progressPct > 80 ? "#FBBF24" : "#7F77DD",
                    borderRadius: 6,
                    transition: "width 0.2s ease",
                  }}
                />
              </div>
              <div
                style={{
                  fontSize: 9,
                  color: "#333",
                  marginTop: 3,
                  textAlign: "right",
                }}
              >
                {((sampleCount * 100) / 1000).toFixed(1)}s of data
              </div>
            </div>

            {/* Export Buttons */}
            <div
              style={{
                fontSize: 9,
                color: "#444",
                letterSpacing: 1,
                marginBottom: 8,
                textTransform: "uppercase",
              }}
            >
              Export as CSV
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {[
                {
                  label: "⬇ Joint Angles",
                  sublabel: "J1–J6 degrees over time",
                  onClick: onExportAngles,
                  color: "#7F77DD",
                },
                {
                  label: "⬇ EE Poses",
                  sublabel: "X, Y, Z, Roll, Pitch, Yaw",
                  onClick: onExportPoses,
                  color: "#1D9E75",
                },
                {
                  label: "⬇ Dynamics",
                  sublabel: "Torque, Velocity, Acceleration",
                  onClick: onExportDynamics,
                  color: "#378ADD",
                },
              ].map((btn) => (
                <button
                  key={btn.label}
                  onClick={btn.onClick}
                  disabled={!hasData}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    borderRadius: 10,
                    border: `1px solid ${hasData ? `${btn.color}33` : "rgba(255,255,255,0.06)"}`,
                    background: hasData
                      ? `${btn.color}11`
                      : "rgba(255,255,255,0.03)",
                    color: hasData ? btn.color : "#333",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: hasData ? "pointer" : "not-allowed",
                    transition: "all 0.2s ease",
                    textAlign: "left",
                  }}
                >
                  <span>{btn.label}</span>
                  <span
                    style={{
                      fontSize: 9,
                      color: hasData ? `${btn.color}99` : "#222",
                      fontWeight: 400,
                    }}
                  >
                    {btn.sublabel}
                  </span>
                </button>
              ))}
            </div>

            {/* Footer */}
            {!hasData && (
              <div
                style={{
                  marginTop: 10,
                  fontSize: 9,
                  color: "#333",
                  textAlign: "center",
                }}
              >
                Press Record to start collecting data
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
