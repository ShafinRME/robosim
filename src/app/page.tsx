"use client";
import { useState, useCallback, useEffect } from "react";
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
import { useCollision } from "@/hooks/useCollision";
import { useSingularity } from "@/hooks/useSingularity";
import SingularityPanel from "@/components/panels/SingularityPanel";
import { useDynamics } from "@/hooks/useDynamics";
import DynamicsPanel from "@/components/panels/DynamicsPanel";
import { useGraphData } from "@/hooks/useGraphData";
import DynamicsGraph from "@/components/panels/DynamicsGraph";
import { useDHEditor } from "@/hooks/useDHEditor";
import DHEditorPanel from "@/components/panels/DHEditorPanel";
import { usePerformance } from "@/hooks/usePerformance";
import PerformancePanel from "@/components/panels/PerformancePanel";
import { useDataExport } from "@/hooks/useDataExport";
import DataExportPanel from "@/components/panels/DataExportPanel";
import { useTrajectory } from "@/hooks/useTrajectory";
import { TrajectoryType } from "@/lib/trajectoryPlanner";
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
  // ── 1. Active robot config ────────────────────────────────────────────────
  const [activeConfig, setActiveConfig] = useState<RobotConfig | null>(null);

  // ── 2. Config (derived — must be early so hooks below can use it) ─────────
  const config = activeConfig ?? UR5;

  // ── 3. DH Editor (must be before all hooks that use editableConfig) ────────
  const {
    editableConfig,
    updateDHParam,
    resetToFactory,
    exportAsJSON,
    hasEdits,
  } = useDHEditor(config);

  // ── 4. Robot arm ──────────────────────────────────────────────────────────
  const {
    angles,
    anglesRef,
    endEffectorPose,
    initArm,
    updateAngle,
    resetAngles,
  } = useRobotArm(editableConfig);

  // ── 5. Gripper ────────────────────────────────────────────────────────────
  const { gripperState, registerGripper, setOpenAmount, open, close, toggle } =
    useGripper();

  // ── 6. IK solver ──────────────────────────────────────────────────────────
  const {
    ikState,
    setTargetPosition,
    setTargetRotation,
    solveIKTarget,
    stopIK,
    resetIK,
  } = useIKSolver(editableConfig, angles, (newAngles) => {
    newAngles.forEach((angle, i) => updateAngle(i, angle));
  });

  // ── 7. Waypoints ──────────────────────────────────────────────────────────
  const { waypointState, addWaypoint, removeWaypoint, clearWaypoints } =
    useWaypoints(editableConfig, angles, (newAngles) => {
      newAngles.forEach((angle, i) => updateAngle(i, angle));
    });

  // ── 8. Trajectory ─────────────────────────────────────────────────────────
  const {
    trajectoryState,
    setTrajectoryType,
    setSpeedMultiplier,
    setSegmentDuration,
    runTrajectory,
    stopTrajectory: stopTraj,
  } = useTrajectory(editableConfig, angles, (newAngles) => {
    newAngles.forEach((angle, i) => updateAngle(i, angle));
  });

  // ── 9. Collision detection ────────────────────────────────────────────────
  const { collisionState, checkCollision } = useCollision(
    editableConfig,
    config.id === "scara"
      ? { minLinkDistance: 0.12, groundY: -0.5 }
      : config.id === "planar3dof"
        ? { groundY: -0.5, minLinkDistance: 0.4 }
        : {},
  );

  // ── 10. Singularity detection ──────────────────────────────────────────────
  const {
    result: singularityResult,
    isAvoiding,
    toggleAvoidance,
    applyNudge,
    getStatusColor,
    getStatusLabel,
    getTypeLabel,
  } = useSingularity(editableConfig, angles);

  // ── 11. Auto-avoidance effect ─────────────────────────────────────────────────
  useEffect(() => {
    if (!isAvoiding || !singularityResult.isWarning) return;
    const interval = setInterval(() => {
      const newAngles = applyNudge();
      if (newAngles) {
        newAngles.forEach((angle, i) => updateAngle(i, angle));
        checkCollision(newAngles);
      }
    }, 150);
    return () => clearInterval(interval);
  }, [
    isAvoiding,
    singularityResult.isWarning,
    applyNudge,
    updateAngle,
    checkCollision,
  ]);

  // ── 12. Dynamics ──────────────────────────────────────────────────────────
  const {
    result: dynamicsResult,
    getJointColor,
    getBarColor,
  } = useDynamics(editableConfig, angles);

  // ── 13. Performance monitoring ────────────────────────────────────────────
  const {
    result: performanceResult,
    recordCycle,
    resetAll: resetPerformance,
  } = usePerformance(editableConfig, angles, dynamicsResult);

  // ── 14.Cycle recording — fires when trajectory completes a waypoint ──────────
  useEffect(() => {
    if (trajectoryState.isRunning) return;
    if (trajectoryState.currentWaypointIndex > 0) {
      recordCycle();
    }
  }, [
    trajectoryState.currentWaypointIndex,
    trajectoryState.isRunning,
    recordCycle,
  ]);

  // ── 15. Data export ──────────────────────────────────────────────────────
  const {
    isRecording,
    sampleCount,
    maxSamples,
    toggleRecording,
    exportAngles,
    exportPoses,
    exportDynamics,
    clearSession,
  } = useDataExport(editableConfig, angles, endEffectorPose, dynamicsResult);

  // ── 16. Graph data ────────────────────────────────────────────────────────
  const {
    frameCount,
    isPaused,
    togglePause,
    clearBuffers,
    readMetric,
    getRange,
  } = useGraphData(editableConfig, dynamicsResult);

  // ── 17. Refs ───────────────────────────────────────────────────────────────

  const [showWorkspace, setShowWorkspace] = useState(false);
  const [sceneKey, setSceneKey] = useState(0);

  // ── 18. Robot switcher ─────────────────────────────────────────────────────
  const { activeRobotId, allRobots, selectRobot } = useRobotSwitcher(
    (newConfig: RobotConfig) => {
      setActiveConfig(newConfig);
      resetAngles();
      resetIK();
      clearWaypoints();
      stopTraj();
      setShowWorkspace(false);
      setSceneKey((k) => k + 1);
    },
  );

  // ── 19. Init handler ──────────────────────────────────────────────────────
  const handleInit = useCallback((): DHRobotArm => {
    const arm = initArm();
    registerGripper(arm.gripper);
    return arm;
  }, [initArm, registerGripper]);

  // ── 20. Angle change with collision check ─────────────────────────────────
  const handleAngleChange = useCallback(
    (index: number, value: number) => {
      updateAngle(index, value);
      const newAngles = [...anglesRef.current];
      newAngles[index] = value;
      checkCollision(newAngles);
    },
    [updateAngle, anglesRef, checkCollision],
  );

  // ── 21. Derived values ────────────────────────────────────────────────────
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

  const collisionColors = {
    none: {
      bg: "rgba(29,158,117,0.15)",
      border: "rgba(29,158,117,0.4)",
      text: "#1D9E75",
      dot: "#1D9E75",
    },
    warning: {
      bg: "rgba(251,191,36,0.15)",
      border: "rgba(251,191,36,0.4)",
      text: "#FBBf24",
      dot: "#FBBf24",
    },
    critical: {
      bg: "rgba(239,68,68,0.15)",
      border: "rgba(239,68,68,0.4)",
      text: "#EF4444",
      dot: "#EF4444",
    },
  };
  const cc = collisionColors[collisionState.result.severity];

  // ── 22. Render ────────────────────────────────────────────────────────────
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

      {/* Collision status indicator */}
      <div
        style={{
          position: "absolute",
          top: "84px",
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "4px 12px",
          borderRadius: "999px",
          background: cc.bg,
          border: `1px solid ${cc.border}`,
          zIndex: 40,
          transition: "all 0.3s ease",
        }}
      >
        <div
          style={{
            width: "6px",
            height: "6px",
            borderRadius: "50%",
            background: cc.dot,
            boxShadow: `0 0 6px ${cc.dot}`,
            animation:
              collisionState.result.severity !== "none"
                ? "pulse 1s infinite"
                : "none",
          }}
        />
        <span
          style={{
            fontSize: "10px",
            fontWeight: 600,
            color: cc.text,
            whiteSpace: "nowrap",
          }}
        >
          {collisionState.result.severity === "none"
            ? "✓ No Collision"
            : collisionState.result.message}
        </span>
      </div>

      {/* 3D Scene */}
      <SimulatorCanvas
        key={sceneKey}
        onInit={handleInit}
        anglesRef={anglesRef}
        ikTarget={ikTarget}
        ikStatus={ikStatus}
        config={editableConfig}
        showWorkspace={showWorkspace}
        collisionSeverity={collisionState.result.severity}
        singularityAffectedJoints={singularityResult.affectedJoints}
        singularitySeverity={singularityResult.severity}
      />

      {/* Joint controls */}
      <JointControlPanel
        config={editableConfig}
        angles={angles}
        onAngleChange={handleAngleChange}
        onReset={resetAngles}
      />

      {/* End effector — draggable */}
      <EndEffectorPanel pose={endEffectorPose} />

      {/* Waypoint panel */}
      <WaypointPanel
        waypointState={waypointState}
        trajectoryState={trajectoryState}
        currentTarget={ikTarget}
        onAdd={addWaypoint}
        onRemove={removeWaypoint}
        onClear={clearWaypoints}
        onRun={() => runTrajectory(waypointState.waypoints)}
        onStop={stopTraj}
        onTypeChange={(type: TrajectoryType) => setTrajectoryType(type)}
        onSpeedChange={setSpeedMultiplier}
        onDurationChange={setSegmentDuration}
      />

      {/* IK panel */}
      <IKPanel
        config={editableConfig}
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
      {/* Data export panel — draggable */}
      <DataExportPanel
        isRecording={isRecording}
        sampleCount={sampleCount}
        maxSamples={maxSamples}
        onToggleRecording={toggleRecording}
        onExportAngles={exportAngles}
        onExportPoses={exportPoses}
        onExportDynamics={exportDynamics}
        onClear={clearSession}
      />

      {/* Performance panel — draggable */}
      <PerformancePanel
        result={performanceResult}
        jointNames={editableConfig.joints.map((j) => j.name)}
        onReset={resetPerformance}
      />

      {/* DH Editor panel — draggable */}
      <DHEditorPanel
        config={editableConfig}
        hasEdits={hasEdits}
        onUpdate={updateDHParam}
        onReset={resetToFactory}
        onExport={exportAsJSON}
      />

      {/* Dynamics graph — draggable */}
      <DynamicsGraph
        config={editableConfig}
        frameCount={frameCount}
        isPaused={isPaused}
        onTogglePause={togglePause}
        onClear={clearBuffers}
        readMetric={readMetric}
        getRange={getRange}
      />

      {/* Dynamics panel — draggable */}
      <DynamicsPanel
        result={dynamicsResult}
        jointNames={editableConfig.joints.map((j) => j.name)}
        getJointColor={getJointColor}
        getBarColor={getBarColor}
      />

      {/* Singularity panel — draggable */}
      <SingularityPanel
        result={singularityResult}
        isAvoiding={isAvoiding}
        onToggleAvoidance={toggleAvoidance}
        onApplyNudge={() => {
          const newAngles = applyNudge();
          if (newAngles) {
            newAngles.forEach((angle, i) => updateAngle(i, angle));
            checkCollision(newAngles);
          }
        }}
        getStatusColor={getStatusColor}
        getStatusLabel={getStatusLabel}
        getTypeLabel={getTypeLabel}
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
