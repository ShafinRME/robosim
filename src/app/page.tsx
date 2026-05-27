"use client";
import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import JointControlPanel from "@/components/panels/JointControlPanel";
import EndEffectorPanel from "@/components/panels/EndEffectorPanel";
import IKPanel from "@/components/panels/IKPanel";
import WaypointPanel from "@/components/panels/WaypointPanel";
import GripperPanel from "@/components/panels/GripperPanel";
import RobotSelectorPanel from "@/components/panels/RobotSelectorPanel";
import { useRobotArm } from "@/hooks/useRobotArm";
import { useIKSolver } from "@/hooks/useIKSolver";
import { useWaypoints } from "@/hooks/useWaypoints";
import { useGripper } from "@/hooks/useGripper";
import { useRobotSwitcher } from "@/hooks/useRobotSwitcher";
import { RobotConfig } from "@/types/robot";
import { UR5 } from "@/config/robots";
import { DHRobotArm } from "@/lib/dhGeometry";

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
  // ── Active robot config state ────────────────────────────────────────────
  const [activeConfig, setActiveConfig] = useState<RobotConfig | null>(null);

  // ── Robot arm hook — driven by activeConfig ───────────────────────────────
  const {
    angles,
    anglesRef,
    endEffectorPose,
    initArm,
    updateAngle,
    resetAngles,
  } = useRobotArm(activeConfig ?? UR5);

  // ── Gripper ───────────────────────────────────────────────────────────────
  const { gripperState, registerGripper, setOpenAmount, open, close, toggle } =
    useGripper();

  // ── IK solver ─────────────────────────────────────────────────────────────
  const {
    ikState,
    setTargetPosition,
    setTargetRotation,
    solveIKTarget,
    stopIK,
    resetIK,
  } = useIKSolver(activeConfig ?? UR5, angles, (newAngles) => {
    newAngles.forEach((angle, i) => updateAngle(i, angle));
  });

  // ── Waypoints ─────────────────────────────────────────────────────────────
  const {
    waypointState,
    addWaypoint,
    removeWaypoint,
    clearWaypoints,
    runTrajectory,
    stopTrajectory,
  } = useWaypoints(activeConfig ?? UR5, angles, (newAngles) => {
    newAngles.forEach((angle, i) => updateAngle(i, angle));
  });

  // ── Workspace toggle ──────────────────────────────────────────────────────
  const [showWorkspace, setShowWorkspace] = useState(false);

  // ── Scene rebuild key — changing this remounts SimulatorCanvas ────────────
  const [sceneKey, setSceneKey] = useState(0);

  // ── Robot switcher ────────────────────────────────────────────────────────
  const { activeRobotId, allRobots, selectRobot } = useRobotSwitcher(
    (newConfig: RobotConfig) => {
      setActiveConfig(newConfig);
      resetAngles();
      resetIK();
      clearWaypoints();
      setShowWorkspace(false);
      // Increment key to force SimulatorCanvas remount with new robot
      setSceneKey((k) => k + 1);
    },
  );

  // ── Init handler — registers gripper after arm builds ─────────────────────
  const handleInit = useCallback((): DHRobotArm => {
    const arm = initArm();
    registerGripper(arm.gripper);
    return arm;
  }, [initArm, registerGripper]);

  // ── IK status + target for marker ────────────────────────────────────────
  const ikStatus: "idle" | "solved" | "failed" = ikState.isSolved
    ? "solved"
    : ikState.hasFailed
      ? "failed"
      : "idle";

  const ikTarget = {
    x: ikState.targetPosition.x,
    y: ikState.targetPosition.y,
    z: ikState.targetPosition.z,
  };

  // ── Use activeRobot as the config everywhere ──────────────────────────────
  const config = activeConfig ?? UR5;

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
      {/* Robot selector — top center */}
      <RobotSelectorPanel
        robots={allRobots}
        activeRobotId={activeRobotId}
        onSelect={selectRobot}
      />

      {/* 3D Scene */}
      <SimulatorCanvas
        key={sceneKey}
        onInit={handleInit}
        anglesRef={anglesRef}
        ikTarget={ikTarget}
        ikStatus={ikStatus}
        config={config}
        showWorkspace={showWorkspace}
      />

      {/* Joint controls — top left */}
      <JointControlPanel
        config={config}
        angles={angles}
        onAngleChange={updateAngle}
        onReset={resetAngles}
      />

      {/* End effector — draggable */}
      <EndEffectorPanel pose={endEffectorPose} />

      {/* Waypoint panel — below robot selector */}
      <WaypointPanel
        waypointState={waypointState}
        currentTarget={ikTarget}
        onAdd={addWaypoint}
        onRemove={removeWaypoint}
        onClear={clearWaypoints}
        onRun={runTrajectory}
        onStop={stopTrajectory}
      />

      {/* IK panel — bottom center */}
      <IKPanel
        config={config}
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

      {/* Gripper panel — draggable */}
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
