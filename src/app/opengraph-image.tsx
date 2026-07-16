import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "RoboSim — Browser-Based Robot Arm Simulator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#0a0a0a",
        position: "relative",
      }}
    >
      {/* Faint grid backdrop for a technical/robotics feel */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(55,138,221,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(55,138,221,0.08) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          display: "flex",
        }}
      />

      {/* Geometric robot-arm mark: three joints, two links */}
      <svg
        width="140"
        height="140"
        viewBox="0 0 140 140"
        style={{ marginBottom: 12 }}
      >
        <circle
          cx="30"
          cy="115"
          r="12"
          stroke="#D8A82D"
          strokeWidth="6"
          fill="none"
        />
        <line
          x1="30"
          y1="115"
          x2="68"
          y2="55"
          stroke="#D8A82D"
          strokeWidth="8"
        />
        <circle
          cx="68"
          cy="55"
          r="10"
          stroke="#378ADD"
          strokeWidth="6"
          fill="none"
        />
        <line
          x1="68"
          y1="55"
          x2="118"
          y2="28"
          stroke="#378ADD"
          strokeWidth="8"
        />
        <circle
          cx="118"
          cy="28"
          r="9"
          stroke="#D854A8"
          strokeWidth="6"
          fill="none"
        />
      </svg>

      <div
        style={{
          display: "flex",
          fontSize: 88,
          fontWeight: 800,
          color: "#ffffff",
          letterSpacing: -2,
        }}
      >
        Robo
        <span style={{ color: "#378ADD" }}>Sim</span>
      </div>

      <div
        style={{
          display: "flex",
          fontSize: 26,
          color: "rgba(255,255,255,0.6)",
          marginTop: 14,
          letterSpacing: 1,
        }}
      >
        Browser-Based Robot Arm Simulator · 6-DOF Kinematics · Free
      </div>
    </div>,
    { ...size },
  );
}
