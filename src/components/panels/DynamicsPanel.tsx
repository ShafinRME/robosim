"use client";

import { useState } from "react";
import { useDraggable } from "@/hooks/useDraggable";
import { DynamicsResult } from "@/lib/dynamicsCalculator";

interface DynamicsPanelProps {
  result: DynamicsResult;
  jointNames: string[];
  getJointColor: (ratio: number) => string;
  getBarColor: (ratio: number) => string;
}

export default function DynamicsPanel({
  result,
  jointNames,
  getJointColor,
  getBarColor,
}: DynamicsPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { pos, onMouseDown } = useDraggable({
    x: typeof window !== "undefined" ? window.innerWidth - 320 : 100,
    y: 120,
  });

  const hasViolation = result.hasVelocityViolation || result.hasTorqueViolation;
  const headerColor = hasViolation ? "#EF4444" : "#7F77DD";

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
        border: `1px solid ${headerColor}44`,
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
          ⚡ DYNAMICS
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 10, color: "#aaa" }}>
            Power: {result.totalPower.toFixed(1)}W
          </span>
          {hasViolation && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: "#EF4444",
                background: "rgba(239,68,68,0.15)",
                border: "1px solid rgba(239,68,68,0.4)",
                borderRadius: 6,
                padding: "2px 6px",
              }}
            >
              LIMIT
            </span>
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
          {/* Column Labels */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "48px 1fr 1fr 1fr",
              gap: 4,
              marginBottom: 6,
              paddingBottom: 6,
              borderBottom: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <div />
            {["Torque", "Velocity", "Accel"].map((label) => (
              <div
                key={label}
                style={{
                  color: "#555",
                  fontSize: 9,
                  textAlign: "center",
                  letterSpacing: 0.5,
                }}
              >
                {label}
              </div>
            ))}
          </div>

          {/* Joint Rows */}
          {result.joints.map((joint, i) => {
            const torqueColor = getBarColor(joint.torqueRatio);
            const velColor = getBarColor(joint.velocityRatio);
            const accelColor = getBarColor(joint.accelRatio);
            const jointColor = getJointColor(
              Math.max(joint.torqueRatio, joint.velocityRatio),
            );

            return (
              <div
                key={i}
                style={{
                  display: "grid",
                  gridTemplateColumns: "48px 1fr 1fr 1fr",
                  gap: 4,
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <div
                  style={{ fontSize: 11, fontWeight: 600, color: jointColor }}
                >
                  {jointNames[i]?.split(" ")[0] ?? `J${i + 1}`}
                </div>

                {/* Torque bar */}
                <div>
                  <div
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      borderRadius: 4,
                      height: 14,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(1, joint.torqueRatio) * 100}%`,
                        height: "100%",
                        background: torqueColor,
                        borderRadius: 4,
                        transition: "width 0.1s ease",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: 9,
                      color: "#555",
                      textAlign: "center",
                      marginTop: 1,
                    }}
                  >
                    {joint.torque.toFixed(1)}Nm
                  </div>
                </div>

                {/* Velocity bar */}
                <div>
                  <div
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      borderRadius: 4,
                      height: 14,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(1, joint.velocityRatio) * 100}%`,
                        height: "100%",
                        background: velColor,
                        borderRadius: 4,
                        transition: "width 0.1s ease",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: 9,
                      color: "#555",
                      textAlign: "center",
                      marginTop: 1,
                    }}
                  >
                    {joint.velocity.toFixed(0)}°/s
                  </div>
                </div>

                {/* Acceleration bar */}
                <div>
                  <div
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      borderRadius: 4,
                      height: 14,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(1, joint.accelRatio) * 100}%`,
                        height: "100%",
                        background: accelColor,
                        borderRadius: 4,
                        transition: "width 0.1s ease",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: 9,
                      color: "#555",
                      textAlign: "center",
                      marginTop: 1,
                    }}
                  >
                    {joint.acceleration.toFixed(0)}°/s²
                  </div>
                </div>
              </div>
            );
          })}

          {/* Footer */}
          <div
            style={{
              marginTop: 8,
              paddingTop: 8,
              borderTop: "1px solid rgba(255,255,255,0.06)",
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: 10, color: "#555" }}>
              Worst torque:{" "}
              <span style={{ color: "#FBBF24" }}>
                J{result.worstTorqueJoint + 1}
              </span>
            </span>
            <span style={{ fontSize: 10, color: "#555" }}>
              Worst vel:{" "}
              <span style={{ color: "#FBBF24" }}>
                J{result.worstVelocityJoint + 1}
              </span>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
