"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRobotArm } from "@/hooks/useRobotArm";
import { analyzeWorkspace, WorkspaceStats } from "@/lib/workspaceAnalyzer";
import { UR5, SCARA, PLANAR_3DOF } from "@/config/robots";
import { RobotConfig } from "@/types/robot";

const SimulatorCanvas = dynamic(
  () => import("@/components/simulator/SimulatorCanvas"),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: 380,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
          borderRadius: 14,
        }}
      >
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
          Loading 3D view...
        </p>
      </div>
    ),
  },
);

const AVAILABLE_ROBOTS: Record<string, RobotConfig> = {
  ur5: UR5,
  scara: SCARA,
  planar3dof: PLANAR_3DOF,
};

interface TutorialWorkspaceViewerProps {
  onTaskComplete?: (correct: boolean) => void;
}

export default function TutorialWorkspaceViewer({
  onTaskComplete,
}: TutorialWorkspaceViewerProps) {
  const [robotAId, setRobotAId] = useState("ur5");
  const [robotBId, setRobotBId] = useState("scara");
  const activeConfig = AVAILABLE_ROBOTS[robotAId];

  const { anglesRef, initArm } = useRobotArm(activeConfig);
  const [statsA, setStatsA] = useState<WorkspaceStats | null>(null);
  const [statsB, setStatsB] = useState<WorkspaceStats | null>(null);
  const [isGenerating, setIsGenerating] = useState<"a" | "b" | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  const bothGenerated = statsA !== null && statsB !== null;

  // Feed both generated point clouds into SimulatorCanvas's built-in
  // multi-robot compare renderer — the same mechanism WorkspaceComparePanel
  // uses on the main simulator page, so both clouds render simultaneously,
  // each tinted by that robot's own config.color.
  const compareWorkspaces = useMemo(() => {
    const map = new Map<string, WorkspaceStats>();
    if (statsA) map.set(robotAId, statsA);
    if (statsB) map.set(robotBId, statsB);
    return map;
  }, [statsA, statsB, robotAId, robotBId]);

  const visibleWorkspaces = useMemo(() => {
    const set = new Set<string>();
    if (statsA) set.add(robotAId);
    if (statsB) set.add(robotBId);
    return set;
  }, [statsA, statsB, robotAId, robotBId]);

  const handleGenerate = (which: "a" | "b") => {
    const id = which === "a" ? robotAId : robotBId;
    const config = AVAILABLE_ROBOTS[id];
    setIsGenerating(which);
    setTimeout(() => {
      const result = analyzeWorkspace(config, 3000);
      // Force both clouds to the same neutral color — comparing by hue was
      // letting students match "bigger blob = bigger number" by eye alone.
      // Rendering both clouds identically means the only way to reason
      // about which robot has more volume is to actually generate both,
      // read the hidden stats after answering, and think about 3D spread
      // (not just how far a cloud reaches from center).
      const neutralResult = { ...result, color: "#9ca3af" };
      if (which === "a") setStatsA(neutralResult);
      else setStatsB(neutralResult);
      setIsGenerating(null);
    }, 50);
  };

  const handleSelectAnswer = (robotId: string) => {
    setSelectedAnswer(robotId);
    // Comparing estimated workspace VOLUME instead of max reach — volume
    // depends on spread across all three axes, not just farthest-point
    // distance, so "the cloud that looks wider" isn't a reliable shortcut
    // the way it was for max reach.
    const actualLargerVolumeId =
      statsA!.volumeEst >= statsB!.volumeEst ? robotAId : robotBId;
    const correct = robotId === actualLargerVolumeId;
    onTaskComplete?.(correct);
  };

  const robotLabel = (id: string) => AVAILABLE_ROBOTS[id].name;

  return (
    <div>
      <div
        style={{
          height: 380,
          borderRadius: 14,
          overflow: "hidden",
          border: "1px solid rgba(127,119,221,0.2)",
          marginBottom: 16,
        }}
      >
        <SimulatorCanvas
          key={robotAId}
          onInit={initArm}
          anglesRef={anglesRef}
          config={activeConfig}
          height="380px"
          compareWorkspaces={compareWorkspaces}
          visibleWorkspaces={visibleWorkspaces}
        />
      </div>

      <div
        style={{
          background: "rgba(255,255,255,0.02)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 12,
          padding: "16px 18px",
        }}
      >
        <p
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 12,
          }}
        >
          Pick two different robots and generate each one&apos;s workspace —
          both point clouds render together above, color-coded per robot, then
          predict which has the larger max reach.
        </p>

        <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
          {(["a", "b"] as const).map((slot) => {
            const selectedId = slot === "a" ? robotAId : robotBId;
            const setSelectedId = slot === "a" ? setRobotAId : setRobotBId;
            const stats = slot === "a" ? statsA : statsB;
            const cfg = AVAILABLE_ROBOTS[selectedId];
            return (
              <div
                key={slot}
                style={{
                  flex: 1,
                  background: "rgba(255,255,255,0.02)",
                  border: `1px solid ${cfg.color}33`,
                  borderRadius: 10,
                  padding: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 10,
                    color: "rgba(255,255,255,0.4)",
                    marginBottom: 6,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: cfg.color,
                      display: "inline-block",
                    }}
                  />
                  ROBOT {slot.toUpperCase()}
                </div>
                <select
                  value={selectedId}
                  onChange={(e) => {
                    setSelectedId(e.target.value);
                    if (slot === "a") setStatsA(null);
                    else setStatsB(null);
                    setSelectedAnswer(null);
                  }}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 6,
                    border: "1px solid rgba(255,255,255,0.15)",
                    background: "#0a0a0a",
                    color: "#fff",
                    fontSize: 12,
                    marginBottom: 8,
                  }}
                >
                  {Object.entries(AVAILABLE_ROBOTS).map(([id, c]) => (
                    <option
                      key={id}
                      value={id}
                      disabled={id === (slot === "a" ? robotBId : robotAId)}
                    >
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => handleGenerate(slot)}
                  disabled={isGenerating !== null}
                  style={{
                    width: "100%",
                    padding: "7px 0",
                    borderRadius: 7,
                    border: "none",
                    background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: isGenerating !== null ? "not-allowed" : "pointer",
                    opacity: isGenerating !== null ? 0.6 : 1,
                    marginBottom: 8,
                  }}
                >
                  {isGenerating === slot
                    ? "Sampling..."
                    : stats
                      ? "Regenerate"
                      : "Generate"}
                </button>
                {stats && (
                  <div style={{ fontSize: 11, color: cfg.color }}>
                    {selectedAnswer !== null
                      ? `Est. Volume: ${stats.volumeEst}m³ (Max Reach: ${stats.maxReach}m)`
                      : "✓ Generated — hidden until you answer"}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {bothGenerated && (
          <>
            <p
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.5)",
                marginBottom: 10,
              }}
            >
              Both point clouds above are the same color now — no color shortcut
              this time. Which robot has the larger estimated workspace VOLUME
              (not just reach distance — think about how spread out the cloud is
              across all three dimensions)?
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              {[robotAId, robotBId].map((id) => {
                const isSelected = selectedAnswer === id;
                const showResult = selectedAnswer !== null;
                const actualLargerVolumeId =
                  bothGenerated && statsA!.volumeEst >= statsB!.volumeEst
                    ? robotAId
                    : robotBId;
                const isThisCorrect = id === actualLargerVolumeId;
                return (
                  <button
                    key={id}
                    onClick={() => handleSelectAnswer(id)}
                    disabled={selectedAnswer !== null}
                    style={{
                      flex: 1,
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: `1px solid ${
                        showResult && isSelected
                          ? isThisCorrect
                            ? "rgba(29,158,117,0.4)"
                            : "rgba(239,68,68,0.4)"
                          : "rgba(255,255,255,0.08)"
                      }`,
                      background: isSelected
                        ? "rgba(127,119,221,0.12)"
                        : "rgba(255,255,255,0.015)",
                      color: "rgba(255,255,255,0.7)",
                      fontSize: 13,
                      cursor:
                        selectedAnswer !== null ? "not-allowed" : "pointer",
                    }}
                  >
                    {robotLabel(id)}
                    {showResult && isSelected && (
                      <span
                        style={{
                          marginLeft: 8,
                          fontSize: 11,
                          color: isThisCorrect ? "#1D9E75" : "#EF4444",
                        }}
                      >
                        {isThisCorrect ? "✓" : "✗"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
