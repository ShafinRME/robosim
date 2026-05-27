"use client";
import { RobotConfig } from "@/types/robot";

interface RobotSelectorPanelProps {
  robots: RobotConfig[];
  activeRobotId: string;
  onSelect: (id: string) => void;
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

export default function RobotSelectorPanel({
  robots,
  activeRobotId,
  onSelect,
}: RobotSelectorPanelProps) {
  return (
    <>
      <style>{`
        @keyframes selectorGlow {
          0%, 100% { box-shadow: 0 0 12px rgba(127,119,221,0.08); }
          50%       { box-shadow: 0 0 20px rgba(127,119,221,0.18); }
        }
      `}</style>

      <div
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
        }}
      >
        {/* Label */}
        <div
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

        {/* Robot buttons */}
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

              {/* Name + desc */}
              <div style={{ textAlign: "left" }}>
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
      </div>
    </>
  );
}
