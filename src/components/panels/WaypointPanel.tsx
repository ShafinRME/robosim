"use client";
import { useState } from "react";
import { Waypoint, WaypointState } from "@/hooks/useWaypoints";

interface WaypointPanelProps {
  waypointState: WaypointState;
  currentTarget: { x: number; y: number; z: number };
  onAdd: (x: number, y: number, z: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onRun: () => void;
  onStop: () => void;
}

export default function WaypointPanel({
  waypointState,
  currentTarget,
  onAdd,
  onRemove,
  onClear,
  onRun,
  onStop,
}: WaypointPanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { waypoints, isRunning, currentIndex, totalProgress } = waypointState;

  return (
    <>
      <style>{`
        @keyframes wpGlow {
          0%, 100% { box-shadow: 0 0 16px rgba(29,158,117,0.12); }
          50%       { box-shadow: 0 0 28px rgba(29,158,117,0.25); }
        }
        @keyframes wpPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.6; transform: scale(0.92); }
        }
      `}</style>

      <div
        style={{
          position: "absolute",
          top: "100px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "min(480px, calc(100vw - 48px))",
          background: "rgba(10,10,10,0.82)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          border: "1px solid rgba(29,158,117,0.25)",
          borderRadius: "16px",
          padding: isCollapsed ? "14px 20px" : "18px 20px",
          zIndex: 25,
          animation: "wpGlow 3s ease-in-out infinite",
          transition: "all 0.3s ease",
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: isCollapsed ? 0 : "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "rgba(29,158,117,0.2)",
                border: "1px solid rgba(29,158,117,0.4)",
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
                stroke="#1D9E75"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="5" r="2" />
                <circle cx="19" cy="12" r="2" />
                <circle cx="12" cy="19" r="2" />
                <circle cx="5" cy="12" r="2" />
                <line x1="12" y1="7" x2="17" y2="10" />
                <line x1="19" y1="14" x2="14" y2="17" />
                <line x1="10" y1="19" x2="7" y2="14" />
                <line x1="5" y1="10" x2="10" y2="7" />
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
                Waypoint Trajectory
              </div>
              <div
                style={{
                  fontSize: "10px",
                  color: "rgba(255,255,255,0.35)",
                }}
              >
                {waypoints.length} waypoint{waypoints.length !== 1 ? "s" : ""}
                {isRunning
                  ? ` · executing ${currentIndex + 1}/${waypoints.length}`
                  : ""}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {/* Status dot */}
            {isRunning && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "3px 10px",
                  borderRadius: "999px",
                  background: "rgba(29,158,117,0.15)",
                  border: "1px solid rgba(29,158,117,0.4)",
                }}
              >
                <div
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: "#1D9E75",
                    animation: "wpPulse 0.8s infinite",
                  }}
                />
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#1D9E75",
                  }}
                >
                  Running
                </span>
              </div>
            )}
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
              }}
            >
              {isCollapsed ? "▼" : "▲"}
            </button>
          </div>
        </div>

        {!isCollapsed && (
          <>
            {/* ── Progress bar ── */}
            {isRunning && (
              <div style={{ marginBottom: "12px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "4px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "10px",
                      color: "rgba(255,255,255,0.4)",
                      letterSpacing: "0.08em",
                    }}
                  >
                    TRAJECTORY PROGRESS
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      color: "#1D9E75",
                      fontWeight: 600,
                    }}
                  >
                    {Math.round(totalProgress * 100)}%
                  </span>
                </div>
                <div
                  style={{
                    height: "4px",
                    borderRadius: "2px",
                    background: "rgba(255,255,255,0.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${totalProgress * 100}%`,
                      background: "linear-gradient(90deg, #1D9E75, #7F77DD)",
                      borderRadius: "2px",
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>
              </div>
            )}

            {/* ── Waypoint list ── */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                maxHeight: "160px",
                overflowY: "auto",
                marginBottom: "12px",
                paddingRight: "2px",
              }}
            >
              {waypoints.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "20px",
                    color: "rgba(255,255,255,0.2)",
                    fontSize: "12px",
                    border: "1px dashed rgba(255,255,255,0.08)",
                    borderRadius: "8px",
                  }}
                >
                  No waypoints yet — add from IK target below
                </div>
              ) : (
                waypoints.map((wp, idx) => (
                  <div
                    key={wp.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      background:
                        currentIndex === idx && isRunning
                          ? "rgba(29,158,117,0.15)"
                          : "rgba(255,255,255,0.03)",
                      border:
                        currentIndex === idx && isRunning
                          ? "1px solid rgba(29,158,117,0.4)"
                          : "1px solid rgba(255,255,255,0.06)",
                      transition: "all 0.3s ease",
                    }}
                  >
                    {/* Index badge */}
                    <div
                      style={{
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        background:
                          currentIndex === idx && isRunning
                            ? "#1D9E75"
                            : "rgba(255,255,255,0.1)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          color: "#fff",
                        }}
                      >
                        {idx + 1}
                      </span>
                    </div>

                    {/* Coordinates */}
                    <div style={{ flex: 1, display: "flex", gap: "8px" }}>
                      {[
                        { l: "X", v: wp.x, c: "#EF4444" },
                        { l: "Y", v: wp.y, c: "#22C55E" },
                        { l: "Z", v: wp.z, c: "#3B82F6" },
                      ].map(({ l, v, c }) => (
                        <div
                          key={l}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "3px",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "9px",
                              fontWeight: 700,
                              color: c,
                              letterSpacing: "0.06em",
                            }}
                          >
                            {l}
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              color: "rgba(255,255,255,0.7)",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {v.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Remove button */}
                    <button
                      onClick={() => onRemove(wp.id)}
                      disabled={isRunning}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "rgba(255,255,255,0.25)",
                        cursor: isRunning ? "not-allowed" : "pointer",
                        fontSize: "14px",
                        padding: "2px 4px",
                        borderRadius: "4px",
                        transition: "color 0.2s",
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* ── Action buttons ── */}
            <div style={{ display: "flex", gap: "8px" }}>
              {/* Add current IK target */}
              <button
                onClick={() =>
                  onAdd(currentTarget.x, currentTarget.y, currentTarget.z)
                }
                disabled={isRunning}
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  background: "rgba(29,158,117,0.15)",
                  border: "1px solid rgba(29,158,117,0.4)",
                  borderRadius: "10px",
                  color: "#1D9E75",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: isRunning ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  transition: "all 0.2s",
                }}
              >
                <span style={{ fontSize: "16px", lineHeight: 1 }}>+</span>
                Add IK Target
              </button>

              {/* Run / Stop */}
              <button
                onClick={isRunning ? onStop : onRun}
                disabled={waypoints.length === 0 && !isRunning}
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  background: isRunning
                    ? "rgba(239,68,68,0.15)"
                    : waypoints.length === 0
                      ? "rgba(255,255,255,0.03)"
                      : "rgba(127,119,221,0.85)",
                  border: isRunning
                    ? "1px solid rgba(239,68,68,0.4)"
                    : "1px solid rgba(127,119,221,0.6)",
                  borderRadius: "10px",
                  color: isRunning
                    ? "#EF4444"
                    : waypoints.length === 0
                      ? "rgba(255,255,255,0.2)"
                      : "#fff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor:
                    waypoints.length === 0 && !isRunning
                      ? "not-allowed"
                      : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  transition: "all 0.2s",
                }}
              >
                {isRunning ? "■ Stop" : "▶ Run All"}
              </button>

              {/* Clear */}
              <button
                onClick={onClear}
                disabled={isRunning || waypoints.length === 0}
                style={{
                  padding: "9px 14px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "10px",
                  color: "rgba(255,255,255,0.4)",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor:
                    isRunning || waypoints.length === 0
                      ? "not-allowed"
                      : "pointer",
                  transition: "all 0.2s",
                }}
              >
                ✕
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
