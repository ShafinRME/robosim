"use client";
import dynamic from "next/dynamic";
import JointControlPanel from "@/components/panels/JointControlPanel";
import EndEffectorPanel from "@/components/panels/EndEffectorPanel";
import IKPanel from "@/components/panels/IKPanel";
import { useRobotArm } from "@/hooks/useRobotArm";
import { useIKSolver } from "@/hooks/useIKSolver";
import { UR5 } from "@/config/robots";
import { useCallback, useState } from "react";
import WaypointPanel from "@/components/panels/WaypointPanel";
import { useWaypoints } from "@/hooks/useWaypoints";
import GripperPanel from "@/components/panels/GripperPanel";
import { useGripper } from "@/hooks/useGripper";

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
          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "14px" }}>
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

  // IK solver hook — lives here so page.tsx owns all state
  const {
    ikState,
    setTargetPosition,
    setTargetRotation,
    solveIKTarget,
    stopIK,
    resetIK,
  } = useIKSolver(UR5, angles, (newAngles) => {
    newAngles.forEach((angle, i) => updateAngle(i, angle));
  });

  const {
    waypointState,
    addWaypoint,
    removeWaypoint,
    clearWaypoints,
    runTrajectory,
    stopTrajectory,
  } = useWaypoints(UR5, angles, (newAngles) => {
    newAngles.forEach((angle, i) => updateAngle(i, angle));
  });

  const { gripperState, registerGripper, setOpenAmount, open, close, toggle } =
    useGripper();

  // Derive marker status from IK state
  const [showWorkspace, setShowWorkspace] = useState(false);
  // Called once when arm initializes — registers gripper geometry
  const handleInit = useCallback(() => {
    const arm = initArm();
    registerGripper(arm.gripper);
    return arm;
  }, [initArm, registerGripper]);

  const ikStatus: "idle" | "solved" | "failed" = ikState.isSolved
    ? "solved"
    : ikState.hasFailed
      ? "failed"
      : "idle";

  // ikState stores FK coordinates (x, y, z)
  // targetMarker.update() expects FK coordinates directly
  // dhGeometry fkPosToThree() handles the Y-up conversion internally
  const ikTarget = {
    x: ikState.targetPosition.x,
    y: ikState.targetPosition.y,
    z: ikState.targetPosition.z,
  };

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
      <SimulatorCanvas
        onInit={handleInit}
        anglesRef={anglesRef}
        ikTarget={ikTarget}
        ikStatus={ikStatus}
        config={UR5}
        showWorkspace={showWorkspace}
      />

      <JointControlPanel
        config={UR5}
        angles={angles}
        onAngleChange={updateAngle}
        onReset={resetAngles}
      />

      <EndEffectorPanel pose={endEffectorPose} />

      {/* IKPanel now gets all state from page.tsx */}
      <IKPanel
        config={UR5}
        currentAngles={angles}
        ikState={ikState}
        onSolve={solveIKTarget}
        onStop={stopIK}
        onReset={resetIK}
        onPositionChange={setTargetPosition}
        onRotationChange={setTargetRotation}
        showWorkspace={showWorkspace}
        onToggleWorkspace={() => setShowWorkspace((v) => !v)}
      />

      <WaypointPanel
        waypointState={waypointState}
        currentTarget={ikTarget}
        onAdd={addWaypoint}
        onRemove={removeWaypoint}
        onClear={clearWaypoints}
        onRun={runTrajectory}
        onStop={stopTrajectory}
      />

      <GripperPanel
        gripperState={gripperState}
        onOpen={open}
        onClose={close}
        onToggle={toggle}
        onSetAmount={setOpenAmount}
      />
    </main>
  );
}
