"use client";
import { useState } from "react";
import { GripperState } from "@/hooks/useGripper";
import { useDraggable } from "@/hooks/useDraggable";

interface GripperPanelProps {
  gripperState: GripperState;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
  onSetAmount: (amount: number) => void;
}

export default function GripperPanel({
  gripperState,
  onOpen,
  onClose,
  onToggle,
  onSetAmount,
}: GripperPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { pos, onMouseDown } = useDraggable({ x: 1100, y: 400 });
  const { openAmount, isAnimating, label } = gripperState;
  const openPct = Math.round(openAmount * 100);

  const statusColor =
    openAmount === 0 ? "#EF4444" : openAmount === 1 ? "#1D9E75" : "#FBBf24";

  return (
    <>
      <style>{`
        @keyframes gripperGlow {
          0%, 100% { box-shadow: 0 0 16px rgba(29,158,117,0.10); }
          50%       { box-shadow: 0 0 28px rgba(29,158,117,0.22); }
        }
        @keyframes fingerPulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.5; }
        }
      `}</style>

      <div
        style={{
          position: "fixed",
          left: pos.x,
          top: pos.y,
          cursor: "default",
          width: "220px",
          background: "rgba(10,10,10,0.82)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          border: "1px solid rgba(29,158,117,0.25)",
          borderRadius: "16px",
          padding: "16px",
          zIndex: 25,
          animation: "gripperGlow 3s ease-in-out infinite",
        }}
      >
        {/* ── Header ── */}
        <div
          onMouseDown={onMouseDown}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: collapsed ? 0 : "14px",
            cursor: "grab",
          }}
        >
          {/* Icon */}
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
              flexShrink: 0,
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
              <path d="M6 9V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v5" />
              <path d="M6 9H3v11h18V9h-3" />
              <path d="M9 9v6M15 9v6" />
            </svg>
          </div>

          {/* Title */}
          <div>
            <div
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "#fff",
                letterSpacing: "0.04em",
              }}
            >
              Gripper
            </div>
            <div
              style={{
                fontSize: "10px",
                color: "rgba(255,255,255,0.35)",
              }}
            >
              Pneumatic 2-Finger
            </div>
          </div>

          {/* Status badge */}
          <div
            style={{
              marginLeft: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "2px 8px",
              borderRadius: "999px",
              background: `${statusColor}18`,
              border: `1px solid ${statusColor}44`,
            }}
          >
            <div
              style={{
                width: "5px",
                height: "5px",
                borderRadius: "50%",
                background: statusColor,
                animation: isAnimating ? "fingerPulse 0.4s infinite" : "none",
              }}
            />
            <span
              style={{
                fontSize: "10px",
                fontWeight: 600,
                color: statusColor,
              }}
            >
              {label}
            </span>
          </div>

          {/* Collapse button */}
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setCollapsed((v) => !v)}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "4px",
              color: "rgba(255,255,255,0.5)",
              width: "22px",
              height: "22px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              flexShrink: 0,
            }}
          >
            {collapsed ? "▼" : "▲"}
          </button>
        </div>

        {/* ── Body (collapsible) ── */}
        {!collapsed && (
          <>
            {/* Visual gripper diagram */}
            <div
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: "10px",
                padding: "12px 8px",
                marginBottom: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "60px",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Left finger */}
              <div
                style={{
                  width: "18px",
                  height: "44px",
                  background: "linear-gradient(180deg, #7F77DD, #5550aa)",
                  borderRadius: "3px 3px 0 3px",
                  transform: `translateX(${-openPct * 0.3}px)`,
                  transition: "transform 0.1s ease",
                  boxShadow:
                    openAmount > 0.5 ? "0 0 8px rgba(29,158,117,0.4)" : "none",
                }}
              />

              {/* Gap indicator */}
              <div
                style={{
                  width: `${8 + openPct * 0.6}px`,
                  height: "2px",
                  background: `rgba(29,158,117,${0.2 + openAmount * 0.6})`,
                  borderRadius: "1px",
                  transition: "all 0.1s ease",
                  boxShadow:
                    openAmount > 0
                      ? `0 0 6px rgba(29,158,117,${openAmount * 0.8})`
                      : "none",
                }}
              />

              {/* Right finger */}
              <div
                style={{
                  width: "18px",
                  height: "44px",
                  background: "linear-gradient(180deg, #7F77DD, #5550aa)",
                  borderRadius: "3px 3px 3px 0",
                  transform: `translateX(${openPct * 0.3}px)`,
                  transition: "transform 0.1s ease",
                  boxShadow:
                    openAmount > 0.5 ? "0 0 8px rgba(29,158,117,0.4)" : "none",
                }}
              />

              {/* Percent label */}
              <div
                style={{
                  position: "absolute",
                  bottom: "4px",
                  right: "8px",
                  fontSize: "9px",
                  color: "rgba(255,255,255,0.3)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {openPct}%
              </div>
            </div>

            {/* Slider */}
            <div style={{ marginBottom: "12px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "6px",
                }}
              >
                <span
                  style={{
                    fontSize: "10px",
                    color: "rgba(255,255,255,0.4)",
                    letterSpacing: "0.08em",
                  }}
                >
                  OPENING
                </span>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    color: statusColor,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {openPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={openPct}
                onChange={(e) => onSetAmount(parseInt(e.target.value) / 100)}
                style={{
                  width: "100%",
                  accentColor: "#1D9E75",
                  height: "3px",
                  cursor: "pointer",
                }}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: "3px",
                }}
              >
                <span
                  style={{
                    fontSize: "9px",
                    color: "rgba(255,255,255,0.2)",
                  }}
                >
                  Closed
                </span>
                <span
                  style={{
                    fontSize: "9px",
                    color: "rgba(255,255,255,0.2)",
                  }}
                >
                  Open
                </span>
              </div>
            </div>

            {/* Buttons */}
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                onClick={onClose}
                disabled={isAnimating || openAmount === 0}
                style={{
                  flex: 1,
                  padding: "8px 6px",
                  background:
                    openAmount === 0
                      ? "rgba(239,68,68,0.2)"
                      : "rgba(239,68,68,0.08)",
                  border:
                    openAmount === 0
                      ? "1px solid rgba(239,68,68,0.6)"
                      : "1px solid rgba(239,68,68,0.25)",
                  borderRadius: "8px",
                  color: openAmount === 0 ? "#EF4444" : "rgba(239,68,68,0.6)",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor:
                    isAnimating || openAmount === 0 ? "not-allowed" : "pointer",
                  transition: "all 0.2s",
                  letterSpacing: "0.04em",
                }}
              >
                ✕ Close
              </button>

              <button
                onClick={onToggle}
                disabled={isAnimating}
                style={{
                  padding: "8px 10px",
                  background: "rgba(127,119,221,0.15)",
                  border: "1px solid rgba(127,119,221,0.4)",
                  borderRadius: "8px",
                  color: "#7F77DD",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: isAnimating ? "not-allowed" : "pointer",
                  transition: "all 0.2s",
                }}
              >
                ⇄
              </button>

              <button
                onClick={onOpen}
                disabled={isAnimating || openAmount === 1}
                style={{
                  flex: 1,
                  padding: "8px 6px",
                  background:
                    openAmount === 1
                      ? "rgba(29,158,117,0.2)"
                      : "rgba(29,158,117,0.08)",
                  border:
                    openAmount === 1
                      ? "1px solid rgba(29,158,117,0.6)"
                      : "1px solid rgba(29,158,117,0.25)",
                  borderRadius: "8px",
                  color: openAmount === 1 ? "#1D9E75" : "rgba(29,158,117,0.6)",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor:
                    isAnimating || openAmount === 1 ? "not-allowed" : "pointer",
                  transition: "all 0.2s",
                  letterSpacing: "0.04em",
                }}
              >
                ✓ Open
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
