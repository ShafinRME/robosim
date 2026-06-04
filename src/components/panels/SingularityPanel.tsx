"use client";

import { useState } from "react";
import { useDraggable } from "@/hooks/useDraggable";
import { SingularityResult, SingularityType } from "@/lib/singularityDetector";

interface SingularityPanelProps {
  result: SingularityResult;
  isAvoiding: boolean;
  onToggleAvoidance: () => void;
  onApplyNudge: () => void;
  getStatusColor: () => string;
  getStatusLabel: () => string;
  getTypeLabel: (type: SingularityType) => string;
}

export default function SingularityPanel({
  result,
  isAvoiding,
  onToggleAvoidance,
  getStatusColor,
  getStatusLabel,
  getTypeLabel,
}: SingularityPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { pos, onMouseDown } = useDraggable({
    x: typeof window !== "undefined" ? window.innerWidth - 320 : 100,
    y: 120,
  });

  const statusColor = getStatusColor();
  const statusLabel = getStatusLabel();
  const barPercent = Math.min(1, result.manipulability / 4.0) * 100;
  const barColor = result.isSingular
    ? "#EF4444"
    : result.isWarning
      ? "#FBBF24"
      : "#1D9E75";

  return (
    <div
      style={{
        position: "fixed",
        left: pos.x,
        top: pos.y,
        zIndex: 50,
        width: 288,
        background: "rgba(10,10,10,0.82)",
        backdropFilter: "blur(20px)",
        border: `1px solid ${statusColor}44`,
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
          marginBottom: collapsed ? 0 : 12,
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
          ⚠ SINGULARITY
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: statusColor,
              background: `${statusColor}22`,
              border: `1px solid ${statusColor}55`,
              borderRadius: 6,
              padding: "2px 8px",
              letterSpacing: 1,
            }}
          >
            {statusLabel}
          </span>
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
          {/* Manipulability Bar */}
          <div style={{ marginBottom: 12 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 4,
              }}
            >
              <span style={{ color: "#aaa", fontSize: 11 }}>
                Manipulability Index
              </span>
              <span
                style={{ color: "#fff", fontSize: 11, fontFamily: "monospace" }}
              >
                w = {result.manipulability.toFixed(4)}
              </span>
            </div>
            <div
              style={{
                background: "rgba(255,255,255,0.08)",
                borderRadius: 6,
                height: 8,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${barPercent}%`,
                  height: "100%",
                  background: barColor,
                  borderRadius: 6,
                  transition: "width 0.15s ease, background 0.3s ease",
                }}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: 3,
              }}
            >
              <span style={{ color: "#EF4444", fontSize: 10 }}>Singular</span>
              <span style={{ color: "#1D9E75", fontSize: 10 }}>Safe</span>
            </div>
          </div>

          {/* Singularity Type */}
          <div
            style={{
              background: "rgba(255,255,255,0.05)",
              borderRadius: 10,
              padding: "8px 12px",
              marginBottom: 10,
            }}
          >
            <div style={{ color: "#aaa", fontSize: 11, marginBottom: 4 }}>
              Type
            </div>
            <div
              style={{
                color: result.type === "none" ? "#1D9E75" : "#FBBF24",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {getTypeLabel(result.type)}
            </div>
          </div>

          {/* Affected Joints */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ color: "#aaa", fontSize: 11, marginBottom: 6 }}>
              Affected Joints
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const affected = result.affectedJoints.includes(i);
                return (
                  <div
                    key={i}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                      fontWeight: 700,
                      background: affected
                        ? `${statusColor}33`
                        : "rgba(255,255,255,0.06)",
                      border: `1px solid ${affected ? statusColor : "rgba(255,255,255,0.1)"}`,
                      color: affected ? statusColor : "#666",
                      transition: "all 0.2s ease",
                    }}
                  >
                    J{i + 1}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Severity Bar */}
          {result.isWarning && (
            <div style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 4,
                }}
              >
                <span style={{ color: "#aaa", fontSize: 11 }}>Severity</span>
                <span
                  style={{
                    color: statusColor,
                    fontSize: 11,
                    fontFamily: "monospace",
                  }}
                >
                  {(result.severity * 100).toFixed(1)}%
                </span>
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: 6,
                  height: 6,
                }}
              >
                <div
                  style={{
                    width: `${result.severity * 100}%`,
                    height: "100%",
                    background: statusColor,
                    borderRadius: 6,
                    transition: "width 0.15s ease",
                  }}
                />
              </div>
            </div>
          )}

          {/* Auto-Avoid Toggle */}
          <button
            onClick={onToggleAvoidance}
            style={{
              width: "100%",
              padding: "8px 0",
              borderRadius: 10,
              border: `1px solid ${isAvoiding ? "#7F77DD55" : "rgba(255,255,255,0.12)"}`,
              background: isAvoiding
                ? "rgba(127,119,221,0.18)"
                : "rgba(255,255,255,0.05)",
              color: isAvoiding ? "#7F77DD" : "#888",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              letterSpacing: 0.5,
              transition: "all 0.2s ease",
            }}
          >
            {isAvoiding ? "🛡 Auto-Avoid: ON" : "🛡 Auto-Avoid: OFF"}
          </button>
        </>
      )}
    </div>
  );
}
