"use client";

import dynamic from "next/dynamic";
import JointControlPanel from "@/components/panels/JointControlPanel";
import { useRobotArm } from "@/hooks/useRobotArm";
import { UR5 } from "@/config/robots";
import EndEffectorPanel from "@/components/panels/EndEffectorPanel";

const SimulatorCanvas = dynamic(
  () => import("@/components/simulator/SimulatorCanvas"),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: "2.5rem",
              fontWeight: 700,
              color: "#7F77DD",
              marginBottom: "12px",
            }}
          >
            RoboSim
          </div>
          <p
            style={{
              color: "rgba(255,255,255,0.4)",
              fontSize: "14px",
              animation: "pulse 1.5s infinite",
            }}
          >
            Loading 3D Engine...
          </p>
        </div>
      </div>
    ),
  },
);

export default function Home() {
  const {
    angles,
    anglesRef,
    endEffectorPose,
    initArm,
    updateAngle,
    resetAngles,
  } = useRobotArm(UR5);

  return (
    <main
      style={{
        width: "100%",
        height: "100vh",
        overflow: "hidden",
        background: "#0a0a0a",
        position: "relative",
      }}
    >
      <SimulatorCanvas onInit={initArm} anglesRef={anglesRef} />

      <JointControlPanel
        config={UR5}
        angles={angles}
        onAngleChange={updateAngle}
        onReset={resetAngles}
      />

      <EndEffectorPanel pose={endEffectorPose} />
    </main>
  );
}
