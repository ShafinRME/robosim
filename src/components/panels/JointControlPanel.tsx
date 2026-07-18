"use client";

import { motion } from "framer-motion";
import { RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { RobotConfig } from "@/types/robot";
import DashboardTimerBadge from "@/components/simulator/DashboardTimerBadge";

interface JointControlPanelProps {
  config: RobotConfig;
  angles: number[];
  onAngleChange: (index: number, value: number) => void;
  onReset: () => void;
  activeRobotId?: string;
}

const JOINT_COLORS = [
  "#7F77DD",
  "#1D9E75",
  "#D85A30",
  "#EF9F27",
  "#378ADD",
  "#D4537E",
];

export default function JointControlPanel({
  config,
  angles,
  onAngleChange,
  onReset,
  activeRobotId,
}: JointControlPanelProps) {
  // Default collapsed on mobile — the panel otherwise dominates a small
  // screen on load; the header's chevron acts as a pull-down trigger.
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth <= 640,
  );

  return (
    <>
      <DashboardTimerBadge activeRobotId={activeRobotId} />

      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        data-tutorial-id="joint-controls"
        className="joint-control-panel"
        style={{
          position: "absolute",
          top: "76px",
          left: "20px",
          width: "280px",
          maxHeight: "calc(100vh - 100px)",
          boxSizing: "border-box",
          background: "rgba(10, 10, 10, 0.85)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(127, 119, 221, 0.3)",
          borderRadius: "16px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          zIndex: 10,
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "14px 16px",
            borderBottom: collapsed
              ? "none"
              : "1px solid rgba(127, 119, 221, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
          }}
          onClick={() => setCollapsed(!collapsed)}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: "#7F77DD",
                boxShadow: "0 0 6px #7F77DD",
              }}
            />
            <span
              style={{
                fontSize: "13px",
                fontWeight: 500,
                color: "#ffffff",
                letterSpacing: "0.04em",
              }}
            >
              Joint Controls
            </span>
            <span
              style={{
                fontSize: "10px",
                color: "rgba(127, 119, 221, 0.8)",
                background: "rgba(127, 119, 221, 0.15)",
                padding: "2px 6px",
                borderRadius: "4px",
              }}
            >
              {config.dof}-DOF
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReset();
              }}
              style={{
                background: "rgba(127, 119, 221, 0.15)",
                border: "1px solid rgba(127, 119, 221, 0.3)",
                borderRadius: "6px",
                padding: "4px 6px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                color: "#7F77DD",
              }}
              title="Reset all joints"
            >
              <RotateCcw size={12} />
            </button>
            {collapsed ? (
              <ChevronDown size={14} color="rgba(255,255,255,0.4)" />
            ) : (
              <ChevronUp size={14} color="rgba(255,255,255,0.4)" />
            )}
          </div>
        </div>

        {/* Joint sliders */}
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            transition={{ duration: 0.2 }}
            style={{
              padding: "12px 16px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              overflowY: "auto",
              overscrollBehavior: "contain",
            }}
            className="joint-panel-scroll"
          >
            {config.joints.map((joint, i) => (
              <div key={i} data-tutorial-id={`joint-slider-${i}`}>
                {/* Joint label row */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "6px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <div
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background: JOINT_COLORS[i],
                      }}
                    />
                    <span
                      style={{
                        fontSize: "11px",
                        color: "rgba(255,255,255,0.6)",
                      }}
                    >
                      J{i + 1}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        color: "rgba(255,255,255,0.4)",
                      }}
                    >
                      {joint.name}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 500,
                      color: JOINT_COLORS[i],
                      fontFamily: "monospace",
                      minWidth: "48px",
                      textAlign: "right",
                    }}
                  >
                    {(angles[i] ?? 0).toFixed(
                      config.joints[i]?.jointType === "prismatic" ? 3 : 1,
                    )}
                    {config.joints[i]?.jointType === "prismatic" ? "m" : "°"}
                  </span>
                </div>

                {/* Slider */}
                <div style={{ position: "relative" }}>
                  <input
                    type="range"
                    min={joint.min}
                    max={joint.max}
                    step={joint.max - joint.min < 1 ? 0.001 : 0.5}
                    value={angles[i] ?? 0}
                    onChange={(e) =>
                      onAngleChange(i, parseFloat(e.target.value))
                    }
                    style={{
                      width: "100%",
                      height: "4px",
                      appearance: "none",
                      background: `linear-gradient(to right, ${JOINT_COLORS[i]} ${
                        (((angles[i] ?? 0) - joint.min) /
                          (joint.max - joint.min)) *
                        100
                      }%, rgba(255,255,255,0.1) 0%)`,
                      borderRadius: "2px",
                      outline: "none",
                      cursor: "pointer",
                    }}
                  />
                </div>

                {/* Min/Max labels */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "3px",
                  }}
                >
                  <span
                    style={{ fontSize: "9px", color: "rgba(255,255,255,0.2)" }}
                  >
                    {joint.min}
                    {joint.jointType === "prismatic" ? "m" : "°"}
                  </span>
                  <span
                    style={{ fontSize: "9px", color: "rgba(255,255,255,0.2)" }}
                  >
                    {joint.max}
                    {joint.jointType === "prismatic" ? "m" : "°"}
                  </span>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </motion.div>

      <style>{`
        @media (max-width: 640px) {
          .joint-control-panel {
            top: 90px !important;
            left: 12px !important;
            width: calc(100vw - 24px) !important;
            max-height: calc(100vh - 160px) !important;
            box-sizing: border-box !important;
          }
        }
        .joint-panel-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .joint-panel-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .joint-panel-scroll::-webkit-scrollbar-thumb {
          background: rgba(127, 119, 221, 0.35);
          border-radius: 3px;
        }
        .joint-panel-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(127, 119, 221, 0.55);
        }
      `}</style>
    </>
  );
}
