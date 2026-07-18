"use client";
import { useState } from "react";
import { RobotConfig } from "@/types/robot";

interface RobotSelectorPanelProps {
  robots: RobotConfig[];
  activeRobotId: string;
  onSelect: (id: string) => void;
  importedRobot?: RobotConfig | null;
  onRemoveImported?: () => void;
}

const ROBOT_COLORS: Record<string, string> = {
  ur5: "#7F77DD",
  planar3dof: "#1D9E75",
  scara: "#D85A30",
};

const ROBOT_ICONS: Record<string, string> = {
  ur5: "6",
  planar3dof: "3",
  scara: "4",
};

const ROBOT_DESC: Record<string, string> = {
  ur5: "Universal Robot",
  planar3dof: "Planar Arm",
  scara: "SCARA Robot",
};

// ─── Imported Robot Button ────────────────────────────────────────────────────

function ImportedRobotButton({
  robot,
  isActive,
  onSelect,
  onRemove,
}: {
  robot: RobotConfig;
  isActive: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const color = "#D4537E";

  return (
    <div
      style={{ position: "relative", display: "flex", alignItems: "center" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        onClick={onSelect}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "7px 14px",
          paddingRight: hovered ? "30px" : "14px",
          borderRadius: "10px",
          border: isActive
            ? `1px solid ${color}66`
            : "1px solid rgba(212,83,126,0.2)",
          background: isActive ? `${color}20` : "rgba(212,83,126,0.06)",
          cursor: "pointer",
          transition: "all 0.2s ease",
          outline: "none",
        }}
      >
        {/* DOF badge */}
        <div
          style={{
            width: "22px",
            height: "22px",
            borderRadius: "6px",
            background: isActive ? color : "rgba(212,83,126,0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "11px",
            fontWeight: 800,
            color: isActive ? "#fff" : color,
            transition: "all 0.2s",
            flexShrink: 0,
          }}
        >
          {robot.dof}
        </div>

        {/* Name + desc */}
        <div style={{ textAlign: "left" }}>
          <div
            style={{
              fontSize: "12px",
              fontWeight: 700,
              color: isActive ? "#fff" : "rgba(255,255,255,0.6)",
              letterSpacing: "0.02em",
              whiteSpace: "nowrap",
            }}
          >
            {robot.name}
          </div>
          <div
            style={{
              fontSize: "9px",
              color: isActive ? `${color}cc` : "rgba(212,83,126,0.6)",
              whiteSpace: "nowrap",
            }}
          >
            URDF Import · {robot.dof}-DOF
          </div>
        </div>

        {/* Active dot */}
        {isActive && (
          <div
            style={{
              width: "5px",
              height: "5px",
              borderRadius: "50%",
              background: color,
              boxShadow: `0 0 6px ${color}`,
              marginLeft: "2px",
              flexShrink: 0,
            }}
          />
        )}
      </button>

      {/* ✕ close button — appears on hover */}
      {hovered && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          title="Remove imported robot"
          style={{
            position: "absolute",
            right: "6px",
            top: "50%",
            transform: "translateY(-50%)",
            width: "18px",
            height: "18px",
            borderRadius: "50%",
            border: "1px solid rgba(239,68,68,0.4)",
            background: "rgba(239,68,68,0.15)",
            color: "#EF4444",
            fontSize: "10px",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            lineHeight: 1,
            transition: "all 0.15s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(239,68,68,0.35)";
            e.currentTarget.style.borderColor = "rgba(239,68,68,0.8)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(239,68,68,0.15)";
            e.currentTarget.style.borderColor = "rgba(239,68,68,0.4)";
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function RobotSelectorPanel({
  robots,
  activeRobotId,
  onSelect,
  importedRobot,
  onRemoveImported,
}: RobotSelectorPanelProps) {
  return (
    <>
      <style>{`
        @keyframes selectorGlow {
          0%, 100% { box-shadow: 0 0 12px rgba(127,119,221,0.08); }
          50%       { box-shadow: 0 0 20px rgba(127,119,221,0.18); }
        }
        @media (max-width: 640px) {
          .robot-selector-label { display: none !important; }
          .robot-selector-text { display: none !important; }
          .robot-selector-bar { top: 12px !important; gap: 4px !important; }
        }
        .robot-selector-bar::-webkit-scrollbar { height: 4px; }
        .robot-selector-bar::-webkit-scrollbar-thumb {
          background: rgba(127,119,221,0.35);
          border-radius: 3px;
        }
      `}</style>

      <div
        className="robot-selector-bar"
        style={{
          position: "absolute",
          top: "24px",
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          background: "rgba(10,10,10,0.85)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          border: "1px solid rgba(127,119,221,0.2)",
          borderRadius: "14px",
          padding: "6px",
          zIndex: 40,
          animation: "selectorGlow 3s ease-in-out infinite",
          maxWidth: "calc(100vw - 24px)",
          overflowX: "auto",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {/* Label — hidden on mobile to save space */}
        <div
          className="robot-selector-label"
          style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "rgba(255,255,255,0.3)",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            padding: "0 8px",
            whiteSpace: "nowrap",
          }}
        >
          Robot
        </div>

        {/* Divider */}
        <div
          style={{
            width: "1px",
            height: "24px",
            background: "rgba(255,255,255,0.08)",
          }}
        />

        {/* Built-in robot buttons */}
        {robots.map((robot) => {
          const isActive = robot.id === activeRobotId;
          const color = ROBOT_COLORS[robot.id] ?? "#7F77DD";
          const icon = ROBOT_ICONS[robot.id] ?? "?";
          const desc = ROBOT_DESC[robot.id] ?? "";

          return (
            <button
              key={robot.id}
              onClick={() => onSelect(robot.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "7px 14px",
                borderRadius: "10px",
                border: isActive
                  ? `1px solid ${color}66`
                  : "1px solid transparent",
                background: isActive ? `${color}20` : "transparent",
                cursor: "pointer",
                transition: "all 0.2s ease",
                outline: "none",
              }}
            >
              {/* DOF badge */}
              <div
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "6px",
                  background: isActive ? color : "rgba(255,255,255,0.08)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: isActive ? "#fff" : "rgba(255,255,255,0.4)",
                  transition: "all 0.2s",
                  flexShrink: 0,
                }}
              >
                {icon}
              </div>

              {/* Name + desc — hidden on mobile, DOF badge stays as the
                  only identifier to keep the strip scrollable but compact */}
              <div
                className="robot-selector-text"
                style={{ textAlign: "left" }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: isActive ? "#fff" : "rgba(255,255,255,0.45)",
                    letterSpacing: "0.02em",
                    transition: "color 0.2s",
                    whiteSpace: "nowrap",
                  }}
                >
                  {robot.name}
                </div>
                <div
                  style={{
                    fontSize: "9px",
                    color: isActive ? `${color}cc` : "rgba(255,255,255,0.2)",
                    transition: "color 0.2s",
                    whiteSpace: "nowrap",
                  }}
                >
                  {desc} · {robot.dof}-DOF
                </div>
              </div>

              {/* Active dot */}
              {isActive && (
                <div
                  style={{
                    width: "5px",
                    height: "5px",
                    borderRadius: "50%",
                    background: color,
                    boxShadow: `0 0 6px ${color}`,
                    marginLeft: "2px",
                    flexShrink: 0,
                  }}
                />
              )}
            </button>
          );
        })}

        {/* Imported robot button — only when a URDF robot is loaded */}
        {importedRobot && (
          <>
            {/* Divider before imported robot */}
            <div
              style={{
                width: "1px",
                height: "24px",
                background: "rgba(212,83,126,0.2)",
              }}
            />
            <ImportedRobotButton
              robot={importedRobot}
              isActive={importedRobot.id === activeRobotId}
              onSelect={() => onSelect(importedRobot.id)}
              onRemove={onRemoveImported ?? (() => {})}
            />
          </>
        )}
      </div>
    </>
  );
}
