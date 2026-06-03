"use client";
import { useState } from "react";
import { WaypointState } from "@/hooks/useWaypoints";
import { TrajectoryType } from "@/lib/trajectoryPlanner";
import { TrajectoryState } from "@/hooks/useTrajectory";

interface WaypointPanelProps {
  waypointState: WaypointState;
  trajectoryState: TrajectoryState;
  currentTarget: { x: number; y: number; z: number };
  onAdd: (x: number, y: number, z: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onRun: () => void;
  onStop: () => void;
  onTypeChange: (type: TrajectoryType) => void;
  onSpeedChange: (speed: number) => void;
  onDurationChange: (duration: number) => void;
}

const TRAJECTORY_TYPES: {
  value: TrajectoryType;
  label: string;
  desc: string;
  color: string;
}[] = [
  {
    value: "minimum_jerk",
    label: "Min Jerk",
    desc: "Smoothest",
    color: "#7F77DD",
  },
  {
    value: "trapezoidal",
    label: "Trapezoidal",
    desc: "Industrial",
    color: "#1D9E75",
  },
  {
    value: "cubic",
    label: "Cubic",
    desc: "Balanced",
    color: "#EF9F27",
  },
  {
    value: "linear",
    label: "Linear",
    desc: "Simple",
    color: "#EF4444",
  },
];

const SPEED_OPTIONS = [
  { value: 0.25, label: "0.25×" },
  { value: 0.5, label: "0.5×" },
  { value: 1.0, label: "1×" },
  { value: 2.0, label: "2×" },
  { value: 4.0, label: "4×" },
];

// ─── Velocity Graph ───────────────────────────────────────────────────────────

function getProfilePoints(type: TrajectoryType): { x: number; y: number }[] {
  const N = 60;
  const points = [];
  for (let i = 0; i <= N; i++) {
    const tau = i / N;
    let vel = 0;
    switch (type) {
      case "minimum_jerk":
        vel = 30 * tau ** 2 - 60 * tau ** 3 + 30 * tau ** 4;
        break;
      case "trapezoidal":
        if (tau < 0.2) vel = tau / 0.2;
        else if (tau < 0.8) vel = 1;
        else vel = (1 - tau) / 0.2;
        break;
      case "cubic":
        vel = 6 * tau - 6 * tau ** 2;
        break;
      case "linear":
      default:
        vel = 1;
        break;
    }
    points.push({ x: tau, y: vel });
  }
  return points;
}

function VelocityGraph({ type }: { type: TrajectoryType }) {
  const W = 460,
    H = 60;
  const pad = 6;
  const points = getProfilePoints(type);
  const maxY = Math.max(...points.map((p) => p.y));
  const toSVG = (p: { x: number; y: number }) => ({
    x: pad + p.x * (W - pad * 2),
    y: H - pad - (p.y / maxY) * (H - pad * 2),
  });
  const pathD = points
    .map((p, i) => {
      const { x, y } = toSVG(p);
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  const firstPt = toSVG(points[0]);
  const lastPt = toSVG(points[points.length - 1]);
  const fillD = `${pathD} L ${lastPt.x} ${H - pad} L ${firstPt.x} ${H - pad} Z`;
  const colors: Record<TrajectoryType, string> = {
    minimum_jerk: "#7F77DD",
    trapezoidal: "#1D9E75",
    cubic: "#EF9F27",
    linear: "#EF4444",
  };
  const color = colors[type];
  return (
    <svg
      width="100%"
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{
        background: "rgba(0,0,0,0.3)",
        borderRadius: "6px",
        border: "1px solid rgba(255,255,255,0.06)",
        display: "block",
      }}
    >
      {[0.25, 0.5, 0.75].map((t) => (
        <line
          key={t}
          x1={pad + t * (W - pad * 2)}
          y1={pad}
          x2={pad + t * (W - pad * 2)}
          y2={H - pad}
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
      ))}
      <path d={fillD} fill={color} opacity={0.1} />
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x={pad} y={H - 1} fontSize="7" fill="rgba(255,255,255,0.3)">
        0
      </text>
      <text x={W - pad - 8} y={H - 1} fontSize="7" fill="rgba(255,255,255,0.3)">
        T
      </text>
      <text x={pad + 2} y={pad + 7} fontSize="7" fill={color} opacity={0.7}>
        v
      </text>
    </svg>
  );
}

export default function WaypointPanel({
  waypointState,
  trajectoryState,
  currentTarget,
  onAdd,
  onRemove,
  onClear,
  onRun,
  onStop,
  onTypeChange,
  onSpeedChange,
  onDurationChange,
}: WaypointPanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const { waypoints } = waypointState;
  const {
    isRunning,
    currentWaypointIndex,
    progress,
    trajectoryType,
    speedMultiplier,
    segmentDuration,
  } = trajectoryState;

  return (
    <>
      <style>{`
        @keyframes wpGlow {
          0%, 100% { box-shadow: 0 0 16px rgba(29,158,117,0.12); }
          50%       { box-shadow: 0 0 28px rgba(29,158,117,0.25); }
        }
        @keyframes wpPulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.5; }
        }
      `}</style>

      <div
        style={{
          position: "absolute",
          top: "120px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "min(520px, calc(100vw - 48px))",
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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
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
                  ? ` · wp ${currentWaypointIndex + 1}/${waypoints.length}`
                  : ` · ${TRAJECTORY_TYPES.find((t) => t.value === trajectoryType)?.label}`}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            {isRunning && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "3px 8px",
                  borderRadius: "999px",
                  background: "rgba(29,158,117,0.15)",
                  border: "1px solid rgba(29,158,117,0.4)",
                }}
              >
                <div
                  style={{
                    width: "5px",
                    height: "5px",
                    borderRadius: "50%",
                    background: "#1D9E75",
                    animation: "wpPulse 0.8s infinite",
                  }}
                />
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    color: "#1D9E75",
                  }}
                >
                  Running
                </span>
              </div>
            )}
            {/* Settings toggle */}
            <button
              onClick={() => setShowSettings((v) => !v)}
              style={{
                background: showSettings
                  ? "rgba(127,119,221,0.2)"
                  : "rgba(255,255,255,0.06)",
                border: showSettings
                  ? "1px solid rgba(127,119,221,0.4)"
                  : "1px solid rgba(255,255,255,0.1)",
                borderRadius: "6px",
                color: showSettings ? "#7F77DD" : "rgba(255,255,255,0.5)",
                width: "26px",
                height: "26px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "13px",
              }}
              title="Trajectory settings"
            >
              ⚙
            </button>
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
            {/* ── Trajectory Settings Panel ── */}
            {showSettings && (
              <div
                style={{
                  background: "rgba(127,119,221,0.05)",
                  border: "1px solid rgba(127,119,221,0.15)",
                  borderRadius: "10px",
                  padding: "12px",
                  marginBottom: "12px",
                }}
              >
                {/* Trajectory type selector */}
                <div
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "rgba(255,255,255,0.4)",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    marginBottom: "8px",
                  }}
                >
                  Motion Profile
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "6px",
                    marginBottom: "12px",
                  }}
                >
                  {TRAJECTORY_TYPES.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => onTypeChange(t.value)}
                      style={{
                        padding: "7px 10px",
                        background:
                          trajectoryType === t.value
                            ? `${t.color}22`
                            : "rgba(255,255,255,0.03)",
                        border:
                          trajectoryType === t.value
                            ? `1px solid ${t.color}66`
                            : "1px solid rgba(255,255,255,0.08)",
                        borderRadius: "8px",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: "2px",
                        transition: "all 0.2s",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          color:
                            trajectoryType === t.value
                              ? t.color
                              : "rgba(255,255,255,0.6)",
                        }}
                      >
                        {t.label}
                      </span>
                      <span
                        style={{
                          fontSize: "9px",
                          color: "rgba(255,255,255,0.3)",
                        }}
                      >
                        {t.desc}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Speed multiplier */}
                <div
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "rgba(255,255,255,0.4)",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    marginBottom: "8px",
                  }}
                >
                  Speed
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: "4px",
                    marginBottom: "12px",
                  }}
                >
                  {SPEED_OPTIONS.map((s) => (
                    <button
                      key={s.value}
                      onClick={() => onSpeedChange(s.value)}
                      style={{
                        flex: 1,
                        padding: "5px 4px",
                        background:
                          speedMultiplier === s.value
                            ? "rgba(29,158,117,0.2)"
                            : "rgba(255,255,255,0.03)",
                        border:
                          speedMultiplier === s.value
                            ? "1px solid rgba(29,158,117,0.5)"
                            : "1px solid rgba(255,255,255,0.08)",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "10px",
                        fontWeight: 600,
                        color:
                          speedMultiplier === s.value
                            ? "#1D9E75"
                            : "rgba(255,255,255,0.4)",
                        transition: "all 0.2s",
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {/* Segment duration */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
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
                    Duration/Waypoint
                  </span>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <input
                      type="range"
                      min={0.5}
                      max={5}
                      step={0.5}
                      value={segmentDuration}
                      onChange={(e) =>
                        onDurationChange(parseFloat(e.target.value))
                      }
                      style={{
                        width: "80px",
                        accentColor: "#1D9E75",
                        height: "3px",
                        cursor: "pointer",
                      }}
                    />
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#1D9E75",
                        minWidth: "28px",
                      }}
                    >
                      {segmentDuration}s
                    </span>
                  </div>
                </div>

                {/* Velocity profile preview */}
                <div style={{ marginTop: "12px" }}>
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "rgba(255,255,255,0.4)",
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      marginBottom: "6px",
                    }}
                  >
                    Velocity Profile
                  </div>
                  <VelocityGraph type={trajectoryType} />
                </div>
              </div>
            )}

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
                    {Math.round(progress * 100)}%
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
                      width: `${progress * 100}%`,
                      background: "linear-gradient(90deg, #1D9E75, #7F77DD)",
                      borderRadius: "2px",
                      transition: "width 0.1s ease",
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
                  No waypoints — add from IK target below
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
                        currentWaypointIndex === idx && isRunning
                          ? "rgba(29,158,117,0.15)"
                          : "rgba(255,255,255,0.03)",
                      border:
                        currentWaypointIndex === idx && isRunning
                          ? "1px solid rgba(29,158,117,0.4)"
                          : "1px solid rgba(255,255,255,0.06)",
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div
                      style={{
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        background:
                          currentWaypointIndex === idx && isRunning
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
