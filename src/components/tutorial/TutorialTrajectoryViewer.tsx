/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRobotArm } from "@/hooks/useRobotArm";
import { useTrajectory } from "@/hooks/useTrajectory";
import { generateTrajectory, TrajectoryType } from "@/lib/trajectoryPlanner";
import { PLANAR_3DOF } from "@/config/robots";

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

const ALL_TYPES: TrajectoryType[] = [
  "minimum_jerk",
  "trapezoidal",
  "cubic",
  "linear",
];
const TYPE_LABELS: Record<TrajectoryType, string> = {
  minimum_jerk: "Minimum Jerk",
  trapezoidal: "Trapezoidal",
  cubic: "Cubic",
  linear: "Linear",
};

// Fixed representative move used to compute each profile's real starting
// velocity/acceleration — same inputs for all 4 types, duration=2s, so the
// comparison is apples-to-apples. This is NOT a hardcoded "linear is the
// answer" assumption: the grading key below is derived by actually calling
// generateTrajectory() and reading its real output for all 4 types, so it
// stays correct even if the underlying math in trajectoryPlanner.ts changes.
const SAMPLE_START = [0, 0, 0];
const SAMPLE_END = [90, 0, 0];
const SAMPLE_DURATION = 2;

interface TutorialTrajectoryViewerProps {
  onBothCorrectChange?: (bothCorrect: boolean) => void;
}

export default function TutorialTrajectoryViewer({
  onBothCorrectChange,
}: TutorialTrajectoryViewerProps) {
  const { angles, anglesRef, initArm, updateAngle, resetAngles } =
    useRobotArm(PLANAR_3DOF);
  const { trajectoryState, setTrajectoryType, runTrajectory, stopTrajectory } =
    useTrajectory(PLANAR_3DOF, angles, (newAngles) => {
      newAngles.forEach((angle, i) => updateAngle(i, angle));
    });

  const [ranTypes, setRanTypes] = useState<Set<TrajectoryType>>(new Set());
  const [answerVel, setAnswerVel] = useState<TrajectoryType | null>(null);
  const [answerSmooth, setAnswerSmooth] = useState<TrajectoryType | null>(null);
  // Tracks a run request that's waiting for trajectoryState.trajectoryType
  // to actually update before calling runTrajectory — setTrajectoryType's
  // state update is async, and runTrajectory reads the type via closure,
  // so calling both back-to-back risks running the PREVIOUS type. Using an
  // effect that fires once the state has genuinely landed is more reliable
  // than a setTimeout(0) guess.
  const [pendingRunType, setPendingRunType] = useState<TrajectoryType | null>(
    null,
  );

  useEffect(() => {
    if (
      pendingRunType !== null &&
      trajectoryState.trajectoryType === pendingRunType
    ) {
      setPendingRunType(null);
      runTrajectory([{ id: "tutorial-wp", label: "Target", x: 2, y: 1, z: 0 }]);
    }
  }, [pendingRunType, trajectoryState.trajectoryType, runTrajectory]);

  // Real computed ground truth — never hardcoded. Recomputes each render
  // (cheap: 4 calls generating 61 samples each) directly from the actual
  // trajectory library, so the "correct answer" always matches reality.
  const groundTruth = useMemo(() => {
    const startData: Record<TrajectoryType, { vel: number; acc: number }> =
      {} as any;
    for (const type of ALL_TYPES) {
      const traj = generateTrajectory(
        SAMPLE_START,
        SAMPLE_END,
        SAMPLE_DURATION,
        type,
        0,
      );
      const first = traj.joints[0].points[0];
      startData[type] = { vel: first.velocity, acc: first.acceleration };
    }
    // The profile with the largest |starting velocity| — genuinely jumps
    // to speed instantly rather than ramping up.
    const nonzeroVelType = ALL_TYPES.reduce((best, t) =>
      Math.abs(startData[t].vel) > Math.abs(startData[best].vel) ? t : best,
    );
    // The profile with the smallest |starting velocity| AND smallest
    // |starting acceleration| combined — the truly smooth start.
    const smoothestType = ALL_TYPES.reduce((best, t) => {
      const score = Math.abs(startData[t].vel) + Math.abs(startData[t].acc);
      const bestScore =
        Math.abs(startData[best].vel) + Math.abs(startData[best].acc);
      return score < bestScore ? t : best;
    });
    return { startData, nonzeroVelType, smoothestType };
  }, []);

  const handleRun = (type: TrajectoryType) => {
    // Reset to the starting pose before every run — without this, once the
    // arm reaches the target on the first click, every later click re-runs
    // a trajectory FROM the target TO the same target (zero distance), so
    // there's nothing visible to move regardless of profile type. Resetting
    // first guarantees a full, visible move every single time.
    resetAngles();
    setTrajectoryType(type);
    setRanTypes((prev) => new Set(prev).add(type));
    setPendingRunType(type);
  };

  const allRan = ranTypes.size === ALL_TYPES.length;

  const handleAnswerVel = (type: TrajectoryType) => {
    setAnswerVel(type);
    checkComplete(type, answerSmooth);
  };
  const handleAnswerSmooth = (type: TrajectoryType) => {
    setAnswerSmooth(type);
    checkComplete(answerVel, type);
  };
  const checkComplete = (
    vel: TrajectoryType | null,
    smooth: TrajectoryType | null,
  ) => {
    if (vel === null || smooth === null) return;
    const bothCorrect =
      vel === groundTruth.nonzeroVelType &&
      smooth === groundTruth.smoothestType;
    onBothCorrectChange?.(bothCorrect);
  };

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
          onInit={initArm}
          anglesRef={anglesRef}
          config={PLANAR_3DOF}
          height="380px"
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
          Run each profile type below and watch the arm&apos;s motion carefully
          — notice how it starts and stops differently for each.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
            marginBottom: 16,
          }}
        >
          {ALL_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => handleRun(type)}
              disabled={trajectoryState.isRunning}
              style={{
                padding: "9px 0",
                borderRadius: 8,
                border: `1px solid ${ranTypes.has(type) ? "rgba(29,158,117,0.35)" : "rgba(127,119,221,0.25)"}`,
                background: ranTypes.has(type)
                  ? "rgba(29,158,117,0.08)"
                  : "rgba(127,119,221,0.06)",
                color: ranTypes.has(type) ? "#1D9E75" : "#7F77DD",
                fontSize: 12,
                fontWeight: 700,
                cursor: trajectoryState.isRunning ? "not-allowed" : "pointer",
              }}
            >
              {ranTypes.has(type) ? "✓ " : ""}
              {TYPE_LABELS[type]}
            </button>
          ))}
        </div>

        {!allRan && (
          <p
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.4)",
              marginBottom: 4,
            }}
          >
            Run all 4 profile types before answering ({ranTypes.size}/4 done).
          </p>
        )}

        {allRan && (
          <>
            <div style={{ marginBottom: 18 }}>
              <p
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.6)",
                  marginBottom: 8,
                }}
              >
                <strong style={{ color: "#fff" }}>Question 1:</strong> Which
                profile jumps to full speed <em>instantly</em> at the start,
                with no ramp-up at all?
              </p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {ALL_TYPES.map((type) => (
                  <button
                    key={type}
                    onClick={() => handleAnswerVel(type)}
                    disabled={answerVel !== null}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 7,
                      border: `1px solid ${
                        answerVel === type
                          ? type === groundTruth.nonzeroVelType
                            ? "rgba(29,158,117,0.4)"
                            : "rgba(239,68,68,0.4)"
                          : "rgba(255,255,255,0.1)"
                      }`,
                      background:
                        answerVel === type
                          ? "rgba(127,119,221,0.12)"
                          : "transparent",
                      color: "rgba(255,255,255,0.7)",
                      fontSize: 12,
                      cursor: answerVel !== null ? "not-allowed" : "pointer",
                    }}
                  >
                    {TYPE_LABELS[type]}
                    {answerVel === type && (
                      <span style={{ marginLeft: 6 }}>
                        {type === groundTruth.nonzeroVelType ? "✓" : "✗"}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.6)",
                  marginBottom: 8,
                }}
              >
                <strong style={{ color: "#fff" }}>Question 2:</strong> Which
                profile has the smoothest possible start — both zero velocity{" "}
                <em>and</em> zero acceleration at t=0?
              </p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {ALL_TYPES.map((type) => (
                  <button
                    key={type}
                    onClick={() => handleAnswerSmooth(type)}
                    disabled={answerSmooth !== null}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 7,
                      border: `1px solid ${
                        answerSmooth === type
                          ? type === groundTruth.smoothestType
                            ? "rgba(29,158,117,0.4)"
                            : "rgba(239,68,68,0.4)"
                          : "rgba(255,255,255,0.1)"
                      }`,
                      background:
                        answerSmooth === type
                          ? "rgba(127,119,221,0.12)"
                          : "transparent",
                      color: "rgba(255,255,255,0.7)",
                      fontSize: 12,
                      cursor: answerSmooth !== null ? "not-allowed" : "pointer",
                    }}
                  >
                    {TYPE_LABELS[type]}
                    {answerSmooth === type && (
                      <span style={{ marginLeft: 6 }}>
                        {type === groundTruth.smoothestType ? "✓" : "✗"}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
