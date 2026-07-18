/* eslint-disable react-hooks/refs */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import JointControlPanel from "@/components/panels/JointControlPanel";
import EndEffectorPanel from "@/components/panels/EndEffectorPanel";
import IKPanel from "@/components/panels/IKPanel";
import WaypointPanel from "@/components/panels/WaypointPanel";
import GripperPanel from "@/components/panels/GripperPanel";
import RobotSelectorPanel from "@/components/panels/RobotSelectorPanel";
import SingularityPanel from "@/components/panels/SingularityPanel";
import DynamicsPanel from "@/components/panels/DynamicsPanel";
import DynamicsGraph from "@/components/panels/DynamicsGraph";
import DHEditorPanel from "@/components/panels/DHEditorPanel";
import PerformancePanel from "@/components/panels/PerformancePanel";
import DataExportPanel from "@/components/panels/DataExportPanel";
import JacobianPanel from "@/components/panels/JacobianPanel";
import EulerQuaternionPanel from "@/components/panels/EulerQuaternionPanel";
import WorkspaceComparePanel from "@/components/panels/WorkspaceComparePanel";
import TheoryPanel from "@/components/panels/TheoryPanel";
import ChallengePanel from "@/components/panels/ChallengePanel";
import URDFImportPanel from "@/components/panels/URDFImportPanel";
import PythonBridgePanel from "@/components/panels/PythonBridgePanel";
import PickPlacePanel from "@/components/panels/PickPlacePanel";
import { usePickPlace } from "@/hooks/usePickPlace";
import MultiRobotPanel from "@/components/panels/MultiRobotPanel";
import { useMultiRobot } from "@/hooks/useMultiRobot";
import ROS2BridgePanel from "@/components/panels/ROS2BridgePanel";
import SensorPanel from "@/components/panels/SensorPanel";
import { useSensors } from "@/hooks/useSensors";
import BenchmarkPanel from "@/components/panels/BenchmarkPanel";
import { useBenchmark } from "@/hooks/useBenchmark";
import { useChallenge } from "@/hooks/useChallenge";
import { analyzeWorkspace, WorkspaceStats } from "@/lib/workspaceAnalyzer";
import { findMultipleIKSolutions, IKSolution } from "@/lib/ikSolutionFinder";
import { useTutorial } from "@/hooks/useTutorial";
import TutorialOverlay from "@/components/tutorial/TutorialOverlay";
import TutorialLauncher from "@/components/tutorial/TutorialLauncher";
import { ROBOTS } from "@/config/robots";
import SidebarStrip from "@/components/sidebar/SidebarStrip";
import SidebarPanel from "@/components/sidebar/SidebarPanel";
import { useRobotArm } from "@/hooks/useRobotArm";
import { useIKSolver } from "@/hooks/useIKSolver";
import { useWaypoints } from "@/hooks/useWaypoints";
import { useGripper } from "@/hooks/useGripper";
import { useCollision } from "@/hooks/useCollision";
import { useSingularity } from "@/hooks/useSingularity";
import { useDynamics } from "@/hooks/useDynamics";
import { useGraphData } from "@/hooks/useGraphData";
import { useDHEditor } from "@/hooks/useDHEditor";
import { usePerformance } from "@/hooks/usePerformance";
import { useDataExport } from "@/hooks/useDataExport";
import { useTrajectory } from "@/hooks/useTrajectory";
import { usePanelManager } from "@/hooks/usePanelManager";
import { TrajectoryType } from "@/lib/trajectoryPlanner";
import { useRobotSwitcher } from "@/hooks/useRobotSwitcher";
import { RobotConfig } from "@/types/robot";
import { UR5 } from "@/config/robots";
import { DHRobotArm } from "@/lib/dhGeometry";
import SaveDesignButton from "@/components/simulator/SaveDesignButton";
import { updateSessionRobotAction } from "@/app/actions/session";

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
              marginBottom: "12px",
            }}
          >
            <span style={{ color: "#fff" }}>Robo</span>
            <span style={{ color: "#378ADD" }}>Sim</span>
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
  // ── 0. Refs that must exist before any callback ───────────────────────────
  const setActiveRobotIdRef = useRef<((id: string) => void) | null>(null);

  // ── 1. Panel Manager ──────────────────────────────────────────────────────
  const {
    panelOrder,
    openPanels,
    activePanel,
    togglePanel,
    closePanel,
    closeAll,
    reorderPanels,
    resetOrder,
    isPanelOpen,
  } = usePanelManager();

  // ── 2. Active robot config ────────────────────────────────────────────────
  const [activeConfig, setActiveConfig] = useState<RobotConfig | null>(null);
  const config = activeConfig ?? UR5;

  // ── 3. DH Editor ──────────────────────────────────────────────────────────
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
    onAnimationCompleteRef,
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

  // ── 10. Singularity detection ─────────────────────────────────────────────
  const {
    result: singularityResult,
    isAvoiding,
    toggleAvoidance,
    applyNudge,
    getStatusColor,
    getStatusLabel,
    getTypeLabel,
  } = useSingularity(editableConfig, angles);

  // ── 10b. Challenge system ─────────────────────────────────────────────────
  const {
    activeChallenge,
    progress: challengeProgress,
    isSolved: challengeSolved,
    goalText: challengeGoalText,
    score: challengeScore,
    startChallenge,
    exitChallenge,
    rerollChallenge,
    allChallenges,
  } = useChallenge({
    angles,
    endEffectorPose,
    manipulability: singularityResult.manipulability,
  });

  // ── 11. Auto-avoidance ────────────────────────────────────────────────────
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

  // ── 13. Performance ───────────────────────────────────────────────────────
  const {
    result: performanceResult,
    recordCycle,
    resetAll: resetPerformance,
  } = usePerformance(editableConfig, angles, dynamicsResult);

  // ── 14. Cycle recording ───────────────────────────────────────────────────
  useEffect(() => {
    if (trajectoryState.isRunning) return;
    if (trajectoryState.currentWaypointIndex > 0) recordCycle();
  }, [
    trajectoryState.currentWaypointIndex,
    trajectoryState.isRunning,
    recordCycle,
  ]);

  // ── 14b. Tutorial system ──────────────────────────────────────────────────
  const {
    activeTutorial,
    currentStep,
    stepIndex,
    totalSteps,
    isStepValid,
    startTutorial,
    nextStep,
    prevStep,
    exitTutorial,
    isTutorialCompleted,
  } = useTutorial({
    angles,
    openPanels,
    ikSolved: ikState.isSolved,
  });

  // ── 15. Data export ───────────────────────────────────────────────────────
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

  // ── 15b. Pick and place ───────────────────────────────────────────────────────
  // Pick/place default positions based on active robot workspace
  const pickPlaceDefaults = useMemo(() => {
    const id = editableConfig.id;
    if (id === "scara")
      return {
        pickPos: { x: 1.0, y: 0.0, z: 0.2 },
        placePos: { x: 0.0, y: 1.0, z: 0.2 },
      };
    if (id === "planar3dof")
      return {
        pickPos: { x: 1.0, y: 0.0, z: 0.0 },
        placePos: { x: 0.5, y: 0.8, z: 0.0 },
      };
    // UR5 and URDF robots
    return {
      pickPos: { x: 1.5, y: -0.5, z: 0.5 },
      placePos: { x: 1.5, y: 0.8, z: 0.5 },
    };
  }, [editableConfig.id]);

  const {
    pickPlaceConfig,
    setPickPos,
    setPlacePos,
    sequencerState,
    currentStep: pickPlaceStep,
    isPaused: isPickPlacePaused,
    objectPos,
    objectState,
    startSequence,
    pauseSequence,
    resumeSequence,
    stopSequence,
    resetSequence,
    sequencerIKTarget,
    isSequencerActive,
    notifyIKSolved,
  } = usePickPlace(
    open,
    close,
    {
      x: endEffectorPose.x,
      y: endEffectorPose.y,
      z: endEffectorPose.z,
    },
    pickPlaceDefaults,
  );

  // ── 15c. Multi-robot ──────────────────────────────────────────────────────────
  const {
    multiState,
    isMultiMode,
    activeInstance,
    addRobot: addMultiRobot,
    removeRobot: removeMultiRobot,
    selectRobot: selectMultiRobot,
    setInstanceAngles,
    setInstancePosition,
    toggleMultiMode,
    syncActiveAngles,
  } = useMultiRobot(editableConfig, angles);

  // Sync active instance angles to state periodically
  // (used for ghost freezing when switching — not for real-time rendering)
  useEffect(() => {
    if (!isMultiMode) return;
    const interval = setInterval(() => {
      syncActiveAngles(angles);
    }, 500); // every 500ms is enough for ghost freeze accuracy
    return () => clearInterval(interval);
  }, [angles, isMultiMode, syncActiveAngles]);

  // ── 15d. Sensors ──────────────────────────────────────────────────────────────
  const {
    readings: sensorReadings,
    isActive: isSensorActive,
    proximityConfig,
    encoderBits,
    encoderNoise,
    updateRate: sensorUpdateRate,
    toggleSensors,
    setEncoderBits,
    setEncoderNoise,
    setUpdateRate: setSensorUpdateRate,
    setProximityRange,
    addProximityTarget,
    removeProximityTarget,
    updateProximityTarget,
  } = useSensors(editableConfig, angles, dynamicsResult);

  // ── 15e. Benchmark ────────────────────────────────────────────────────────────
  const {
    status: benchmarkStatus,
    isRunning: isBenchmarkRunning,
    progress: benchmarkProgress,
    report: benchmarkReport,
    config: benchmarkConfig,
    updateConfig: updateBenchmarkConfig,
    runSuite: runBenchmarkSuite,
    runSingle: runBenchmarkSingle,
    reset: resetBenchmark,
    exportReport: exportBenchmarkReport,
  } = useBenchmark(editableConfig);

  // ── 16. Graph data ────────────────────────────────────────────────────────────
  const {
    frameCount,
    isPaused,
    togglePause,
    clearBuffers,
    readMetric,
    getRange,
  } = useGraphData(editableConfig, dynamicsResult);

  // ── 17. State refs ────────────────────────────────────────────────────────
  const [showWorkspace, setShowWorkspace] = useState(false);
  const [showDHFrames, setShowDHFrames] = useState(false);
  const [sceneKey, setSceneKey] = useState(0);
  const [importedRobot, setImportedRobot] = useState<RobotConfig | null>(null);

  // ── 17b. Ghost IK solutions ───────────────────────────────────────────────
  const [showGhosts, setShowGhosts] = useState(false);
  const [ghostSolutions, setGhostSolutions] = useState<IKSolution[]>([]);

  useEffect(() => {
    if (!showGhosts || editableConfig.id !== "ur5") {
      setGhostSolutions([]);
      return;
    }
    const target: [number, number, number] = [
      ikState.targetPosition.x,
      ikState.targetPosition.y,
      ikState.targetPosition.z,
    ];
    const solutions = findMultipleIKSolutions(editableConfig, target, angles);
    setGhostSolutions(solutions);
  }, [showGhosts, ikState.targetPosition, editableConfig, angles]);

  // ── 17c. Workspace comparison ─────────────────────────────────────────────
  const [workspaceStats, setWorkspaceStats] = useState<
    Map<string, WorkspaceStats>
  >(new Map());
  const [visibleWorkspaces, setVisibleWorkspaces] = useState<Set<string>>(
    new Set(),
  );
  const [isComputingWorkspace, setIsComputingWorkspace] = useState(false);

  const allConfigs = Object.values(ROBOTS);

  const handleToggleWorkspace = useCallback(
    (robotId: string) => {
      setVisibleWorkspaces((prev) => {
        const next = new Set(prev);
        if (next.has(robotId)) {
          next.delete(robotId);
          return next;
        }
        if (!workspaceStats.has(robotId)) {
          const cfg = [
            ...allConfigs,
            ...(importedRobot ? [importedRobot] : []),
          ].find((c) => c.id === robotId);
          if (cfg) {
            setIsComputingWorkspace(true);
            setTimeout(() => {
              const stats = analyzeWorkspace(cfg, 3000);
              setWorkspaceStats((prev) => new Map(prev).set(robotId, stats));
              setIsComputingWorkspace(false);
            }, 50);
          }
        }
        next.add(robotId);
        return next;
      });
    },
    [workspaceStats, allConfigs, importedRobot],
  );

  const handleGenerateAll = useCallback(() => {
    setIsComputingWorkspace(true);
    setTimeout(() => {
      const newStats = new Map<string, WorkspaceStats>();
      allConfigs.forEach((cfg) => {
        newStats.set(cfg.id, analyzeWorkspace(cfg, 3000));
      });
      setWorkspaceStats(newStats);
      setVisibleWorkspaces(new Set(allConfigs.map((c) => c.id)));
      setIsComputingWorkspace(false);
    }, 50);
  }, [allConfigs]);

  const handleClearWorkspaces = useCallback(() => {
    setWorkspaceStats(new Map());
    setVisibleWorkspaces(new Set());
  }, []);

  // ── 18. Robot switcher ────────────────────────────────────────────────────
  const { activeRobotId, allRobots, selectRobot, setActiveRobotId } =
    useRobotSwitcher((newConfig: RobotConfig) => {
      setActiveConfig(newConfig);
      resetAngles();
      resetIK();
      clearWaypoints();
      stopTraj();
      setShowWorkspace(false);
      setSceneKey((k) => k + 1);
      // Keep simulation_sessions.robot_used accurate — no-op for
      // premium/admin (they have no matching open normal-tier row), so
      // safe to call unconditionally here rather than gating on role.
      updateSessionRobotAction(newConfig.id);
    });

  // Wire ref immediately after useRobotSwitcher — safe, runs every render
  setActiveRobotIdRef.current = setActiveRobotId;

  // ── 18b. URDF import handler ──────────────────────────────────────────────
  const handleURDFImport = useCallback(
    (importedConfig: RobotConfig) => {
      setActiveConfig(importedConfig);
      setImportedRobot(importedConfig);
      setActiveRobotIdRef.current?.(importedConfig.id);
      resetAngles();
      resetIK();
      clearWaypoints();
      stopTraj();
      setShowWorkspace(false);
      setSceneKey((k) => k + 1);
      closePanel("urdf");
      updateSessionRobotAction(importedConfig.id);
    },
    [resetAngles, resetIK, clearWaypoints, stopTraj, closePanel],
  );

  // ── 18c. Remove imported robot ────────────────────────────────────────────
  const handleRemoveImported = useCallback(() => {
    setImportedRobot(null);
    setActiveConfig(UR5);
    setActiveRobotIdRef.current?.("ur5");
    resetAngles();
    resetIK();
    clearWaypoints();
    stopTraj();
    setShowWorkspace(false);
    setSceneKey((k) => k + 1);
    updateSessionRobotAction(UR5.id);
  }, [resetAngles, resetIK, clearWaypoints, stopTraj]);

  // ── 18d. Unified robot select ─────────────────────────────────────────────
  const handleSelectRobot = useCallback(
    (id: string) => {
      if (id === activeRobotId) return;
      if (importedRobot && id === importedRobot.id) {
        setActiveRobotIdRef.current?.(importedRobot.id);
        setActiveConfig(importedRobot);
        resetAngles();
        resetIK();
        clearWaypoints();
        stopTraj();
        setShowWorkspace(false);
        setSceneKey((k) => k + 1);
        updateSessionRobotAction(importedRobot.id);
      } else {
        setImportedRobot((prev) => {
          // keep importedRobot state but just switch away from it
          return prev;
        });
        selectRobot(id);
      }
    },
    [
      activeRobotId,
      importedRobot,
      selectRobot,
      resetAngles,
      resetIK,
      clearWaypoints,
      stopTraj,
    ],
  );

  // ── 19. Init handler ──────────────────────────────────────────────────────
  const handleInit = useCallback((): DHRobotArm => {
    const arm = initArm();
    registerGripper(arm.gripper);
    return arm;
  }, [initArm, registerGripper]);

  // ── 20. Angle change ──────────────────────────────────────────────────────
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

  useEffect(() => {
    // Keep callback alive as long as hook is mounted
    // notifyIKSolved internally checks waitingForIKRef so safe to always set
    onAnimationCompleteRef.current = () => notifyIKSolved();
  }, [notifyIKSolved]);

  useEffect(() => {
    if (!sequencerIKTarget || !isSequencerActive) return;
    // For SCARA use neutral rotation — wrist rotation handled by J4
    const rotation =
      editableConfig.id === "scara"
        ? { x: 0, y: 0, z: 0 }
        : editableConfig.id === "planar3dof"
          ? { x: 0, y: 0, z: 0 }
          : { x: 90, y: 0, z: 0 }; // UR5 default
    solveIKTarget(sequencerIKTarget, rotation);
  }, [sequencerIKTarget, isSequencerActive, editableConfig.id]);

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
      <TutorialOverlay
        activeTutorial={activeTutorial}
        currentStep={currentStep}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        isStepValid={isStepValid}
        onNext={nextStep}
        onPrev={prevStep}
        onExit={exitTutorial}
      />

      <RobotSelectorPanel
        robots={allRobots}
        activeRobotId={activeRobotId}
        onSelect={handleSelectRobot}
        importedRobot={importedRobot}
        onRemoveImported={handleRemoveImported}
      />

      <div
        className="sim-status-row"
        style={{
          position: "absolute",
          top: "84px",
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          zIndex: 60,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "4px 12px",
            borderRadius: "999px",
            background: cc.bg,
            border: `1px solid ${cc.border}`,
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

        <button
          onClick={() => setShowDHFrames((v) => !v)}
          style={{
            padding: "4px 12px",
            borderRadius: "999px",
            background: showDHFrames
              ? "rgba(127,119,221,0.25)"
              : "rgba(255,255,255,0.05)",
            border: `1px solid ${showDHFrames ? "rgba(127,119,221,0.6)" : "rgba(255,255,255,0.15)"}`,
            color: showDHFrames ? "#7F77DD" : "rgba(255,255,255,0.4)",
            fontSize: "10px",
            fontWeight: 600,
            cursor: "pointer",
            letterSpacing: 0.5,
            transition: "all 0.2s ease",
            whiteSpace: "nowrap",
          }}
        >
          ⊕ DH Frames
        </button>

        <button
          onClick={() => setShowGhosts((v) => !v)}
          style={{
            padding: "4px 12px",
            borderRadius: "999px",
            background: showGhosts
              ? "rgba(29,158,117,0.25)"
              : "rgba(255,255,255,0.05)",
            border: `1px solid ${showGhosts ? "rgba(29,158,117,0.6)" : "rgba(255,255,255,0.15)"}`,
            color: showGhosts ? "#1D9E75" : "rgba(255,255,255,0.4)",
            fontSize: "10px",
            fontWeight: 600,
            cursor: "pointer",
            letterSpacing: 0.5,
            transition: "all 0.2s ease",
            whiteSpace: "nowrap",
          }}
        >
          👻 IK Ghosts
        </button>

        <TutorialLauncher
          onStart={startTutorial}
          isTutorialCompleted={isTutorialCompleted}
          isActive={!!activeTutorial}
          inline
        />

        <SaveDesignButton
          config={editableConfig}
          benchmarkReport={benchmarkReport}
        />
      </div>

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
        showDHFrames={showDHFrames}
        compareWorkspaces={workspaceStats}
        visibleWorkspaces={visibleWorkspaces}
        ghostSolutions={showGhosts ? ghostSolutions.map((s) => s.angles) : []}
        pickPlaceObjectPos={
          isPanelOpen("pickplace") &&
          (isSequencerActive ||
            isPickPlacePaused ||
            sequencerState.currentStepId === "done")
            ? objectPos
            : null
        }
        pickPlaceObjectState={
          isPanelOpen("pickplace") &&
          (isSequencerActive ||
            isPickPlacePaused ||
            sequencerState.currentStepId === "done")
            ? objectState
            : null
        }
        pickMarkerPos={
          isPanelOpen("pickplace") ? pickPlaceConfig.pickPos : null
        }
        placeMarkerPos={
          isPanelOpen("pickplace") ? pickPlaceConfig.placePos : null
        }
        proximityTargets={proximityConfig.targets}
        proximityActive={isSensorActive && isPanelOpen("sensors")}
        multiRobotInstances={isMultiMode ? multiState.instances : []}
        activeInstanceId={multiState.activeInstanceId}
      />

      <JointControlPanel
        config={editableConfig}
        angles={angles}
        onAngleChange={handleAngleChange}
        onReset={resetAngles}
        activeRobotId={editableConfig.id}
      />

      <SidebarStrip
        panelOrder={panelOrder}
        openPanels={openPanels}
        activePanel={activePanel}
        onToggle={togglePanel}
        onReorder={reorderPanels}
        onResetOrder={resetOrder}
        onCloseAll={closeAll}
      />

      <SidebarPanel
        panelId="ik"
        isOpen={isPanelOpen("ik")}
        onClose={() => closePanel("ik")}
      >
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
      </SidebarPanel>

      <SidebarPanel
        panelId="waypoints"
        isOpen={isPanelOpen("waypoints")}
        onClose={() => closePanel("waypoints")}
      >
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
      </SidebarPanel>

      <SidebarPanel
        panelId="gripper"
        isOpen={isPanelOpen("gripper")}
        onClose={() => closePanel("gripper")}
      >
        <GripperPanel
          gripperState={gripperState}
          onOpen={open}
          onClose={close}
          onToggle={toggle}
          onSetAmount={setOpenAmount}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="singularity"
        isOpen={isPanelOpen("singularity")}
        onClose={() => closePanel("singularity")}
      >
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
      </SidebarPanel>

      <SidebarPanel
        panelId="dynamics"
        isOpen={isPanelOpen("dynamics")}
        onClose={() => closePanel("dynamics")}
      >
        <DynamicsPanel
          result={dynamicsResult}
          jointNames={editableConfig.joints.map((j) => j.name)}
          getJointColor={getJointColor}
          getBarColor={getBarColor}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="graph"
        isOpen={isPanelOpen("graph")}
        onClose={() => closePanel("graph")}
      >
        <DynamicsGraph
          config={editableConfig}
          frameCount={frameCount}
          isPaused={isPaused}
          onTogglePause={togglePause}
          onClear={clearBuffers}
          readMetric={readMetric}
          getRange={getRange}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="dheditor"
        isOpen={isPanelOpen("dheditor")}
        onClose={() => closePanel("dheditor")}
      >
        <DHEditorPanel
          config={editableConfig}
          hasEdits={hasEdits}
          onUpdate={updateDHParam}
          onReset={resetToFactory}
          onExport={exportAsJSON}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="performance"
        isOpen={isPanelOpen("performance")}
        onClose={() => closePanel("performance")}
      >
        <PerformancePanel
          result={performanceResult}
          jointNames={editableConfig.joints.map((j) => j.name)}
          onReset={resetPerformance}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="export"
        isOpen={isPanelOpen("export")}
        onClose={() => closePanel("export")}
      >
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
      </SidebarPanel>

      <SidebarPanel
        panelId="endeffector"
        isOpen={isPanelOpen("endeffector")}
        onClose={() => closePanel("endeffector")}
      >
        <EndEffectorPanel pose={endEffectorPose} />
      </SidebarPanel>

      <SidebarPanel
        panelId="jacobian"
        isOpen={isPanelOpen("jacobian")}
        onClose={() => closePanel("jacobian")}
      >
        <JacobianPanel config={editableConfig} anglesDeg={angles} />
      </SidebarPanel>

      <SidebarPanel
        panelId="orientation"
        isOpen={isPanelOpen("orientation")}
        onClose={() => closePanel("orientation")}
      >
        <EulerQuaternionPanel config={editableConfig} anglesDeg={angles} />
      </SidebarPanel>

      <SidebarPanel
        panelId="workspace"
        isOpen={isPanelOpen("workspace")}
        onClose={() => closePanel("workspace")}
      >
        <WorkspaceComparePanel
          configs={allConfigs}
          workspaceStats={workspaceStats}
          visibleWorkspaces={visibleWorkspaces}
          isComputing={isComputingWorkspace}
          onToggleWorkspace={handleToggleWorkspace}
          onGenerateAll={handleGenerateAll}
          onClearAll={handleClearWorkspaces}
          importedRobot={importedRobot}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="theory"
        isOpen={isPanelOpen("theory")}
        onClose={() => closePanel("theory")}
      >
        <TheoryPanel activePanelId={activePanel} />
      </SidebarPanel>

      <SidebarPanel
        panelId="challenge"
        isOpen={isPanelOpen("challenge")}
        onClose={() => closePanel("challenge")}
      >
        <ChallengePanel
          activeChallenge={activeChallenge}
          goalText={challengeGoalText}
          progress={challengeProgress}
          isSolved={challengeSolved}
          score={challengeScore}
          allChallenges={allChallenges}
          onStart={startChallenge}
          onExit={exitChallenge}
          onReroll={rerollChallenge}
          onOpenPanel={togglePanel}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="multirobot"
        isOpen={isPanelOpen("multirobot")}
        onClose={() => closePanel("multirobot")}
      >
        <MultiRobotPanel
          isMultiMode={isMultiMode}
          instances={multiState.instances}
          activeInstanceId={multiState.activeInstanceId}
          availableRobots={allRobots}
          onToggleMultiMode={toggleMultiMode}
          onAddRobot={addMultiRobot}
          onRemoveRobot={removeMultiRobot}
          onSelectRobot={selectMultiRobot}
          onSetPosition={setInstancePosition}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="benchmark"
        isOpen={isPanelOpen("benchmark")}
        onClose={() => closePanel("benchmark")}
      >
        <BenchmarkPanel
          status={benchmarkStatus}
          isRunning={isBenchmarkRunning}
          progress={benchmarkProgress}
          report={benchmarkReport}
          config={benchmarkConfig}
          robotName={editableConfig.name}
          onUpdateConfig={updateBenchmarkConfig}
          onRunSuite={runBenchmarkSuite}
          onRunSingle={runBenchmarkSingle}
          onReset={resetBenchmark}
          onExport={exportBenchmarkReport}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="sensors"
        isOpen={isPanelOpen("sensors")}
        onClose={() => closePanel("sensors")}
      >
        <SensorPanel
          readings={sensorReadings}
          isActive={isSensorActive}
          proximityConfig={proximityConfig}
          encoderBits={encoderBits}
          encoderNoise={encoderNoise}
          updateRate={sensorUpdateRate}
          onToggle={toggleSensors}
          onSetEncoderBits={setEncoderBits}
          onSetEncoderNoise={setEncoderNoise}
          onSetUpdateRate={setSensorUpdateRate}
          onSetProximityRange={setProximityRange}
          onUpdateProximityTarget={updateProximityTarget}
          onRemoveProximityTarget={removeProximityTarget}
          onAddProximityTarget={addProximityTarget}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="ros2"
        isOpen={isPanelOpen("ros2")}
        onClose={() => closePanel("ros2")}
      >
        <ROS2BridgePanel config={editableConfig} anglesDeg={angles} />
      </SidebarPanel>

      <SidebarPanel
        panelId="urdf"
        isOpen={isPanelOpen("urdf")}
        onClose={() => closePanel("urdf")}
      >
        <URDFImportPanel
          onImport={handleURDFImport}
          currentRobotName={
            editableConfig.id.startsWith("urdf-")
              ? editableConfig.name
              : undefined
          }
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="pickplace"
        isOpen={isPanelOpen("pickplace")}
        onClose={() => closePanel("pickplace")}
      >
        <PickPlacePanel
          config={pickPlaceConfig}
          sequencerState={sequencerState}
          currentStep={pickPlaceStep}
          objectState={objectState}
          isPaused={isPickPlacePaused}
          robotId={editableConfig.id}
          onStart={startSequence}
          onPause={pauseSequence}
          onResume={resumeSequence}
          onStop={stopSequence}
          onReset={resetSequence}
          onSetPickPos={setPickPos}
          onSetPlacePos={setPlacePos}
        />
      </SidebarPanel>

      <SidebarPanel
        panelId="python"
        isOpen={isPanelOpen("python")}
        onClose={() => closePanel("python")}
      >
        <PythonBridgePanel
          config={editableConfig}
          sampleCount={sampleCount}
          isRecording={isRecording}
          onOpenExport={() => {
            closePanel("python");
            togglePanel("export");
          }}
        />
      </SidebarPanel>

      <style>{`
        @media (max-width: 640px) {
          .sim-status-row { display: none !important; }
        }
      `}</style>
    </main>
  );
}
