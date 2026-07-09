/* eslint-disable react-hooks/immutability */
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRobotArm } from "@/hooks/useRobotArm";
import { useIKSolver } from "@/hooks/useIKSolver";
import { UR5 } from "@/config/robots";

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

interface TutorialIKViewerProps {
  // Reports task completion (both sub-conditions met) up to the parent
  // lesson, for inclusion in the graded submission.
  onSolvedChange?: (solved: boolean) => void;
}

// Assigned target — deliberately far from the solver's default starting
// target, so the student must actually move all three sliders rather than
// clicking Solve on the pre-loaded value. Verified reachable: distance from
// origin = sqrt(1.9^2 + 0.9^2 + 0.5^2) ≈ 2.16m, safely inside the UR5's
// ~2.45m combined shoulder+elbow reach (unlike an earlier, unverified
// attempt at 2.7/1.4/0.9 ≈ 3.17m, which was actually unreachable).
const ASSIGNED_TARGET = { x: 1.9, y: 0.9, z: 0.5 };
const ASSIGNED_TOLERANCE = 0.15; // meters, per-axis slider match tolerance

// An intentionally unreachable target — well past the arm's maximum
// possible reach — used to force the student through a genuine failure
// before they're allowed to succeed, so they experience the reachability
// boundary firsthand rather than only reading about it in the theory.
const UNREACHABLE_TARGET = { x: 5, y: 5, z: 5 };

export default function TutorialIKViewer({
  onSolvedChange,
}: TutorialIKViewerProps) {
  const { angles, anglesRef, initArm, updateAngle } = useRobotArm(UR5);
  const { ikState, setTargetPosition, solveIKTarget, resetIK } = useIKSolver(
    UR5,
    angles,
    (newAngles) => {
      newAngles.forEach((angle, i) => updateAngle(i, angle));
    },
  );
  const [attempted, setAttempted] = useState(false);
  const [hasSeenFailure, setHasSeenFailure] = useState(false);

  const handleSolve = () => {
    setAttempted(true);
    solveIKTarget();
  };

  const handleTryUnreachable = () => {
    setTargetPosition("x", UNREACHABLE_TARGET.x);
    setTargetPosition("y", UNREACHABLE_TARGET.y);
    setTargetPosition("z", UNREACHABLE_TARGET.z);
    setAttempted(true);
    // solveIKTarget reads ikState synchronously via closure, so pass the
    // unreachable target explicitly rather than relying on state having
    // already updated by the time this runs.
    solveIKTarget(UNREACHABLE_TARGET);
  };

  const matchesAssignedTarget =
    Math.abs(ikState.targetPosition.x - ASSIGNED_TARGET.x) <=
      ASSIGNED_TOLERANCE &&
    Math.abs(ikState.targetPosition.y - ASSIGNED_TARGET.y) <=
      ASSIGNED_TOLERANCE &&
    Math.abs(ikState.targetPosition.z - ASSIGNED_TARGET.z) <=
      ASSIGNED_TOLERANCE;

  // Track failure exposure whenever a solve attempt genuinely fails.
  const justFailed = ikState.hasFailed;
  const failureReportedRef = useState({ last: false })[0];
  if (justFailed !== failureReportedRef.last) {
    failureReportedRef.last = justFailed;
    if (justFailed && !hasSeenFailure) setHasSeenFailure(true);
  }

  // Task complete only when BOTH: the student has experienced at least one
  // genuine failure (proving they understand not all targets are reachable),
  // AND the current solve converged on the specific assigned target (proving
  // they can deliberately reach a real coordinate, not just accept a default).
  const taskComplete =
    hasSeenFailure && ikState.isSolved && matchesAssignedTarget;

  const reportedRef = useState({ last: false })[0];
  if (taskComplete !== reportedRef.last) {
    reportedRef.last = taskComplete;
    onSolvedChange?.(taskComplete);
  }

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
          config={UR5}
          height="380px"
          ikTarget={ikState.targetPosition}
          ikStatus={
            ikState.isSolved ? "solved" : ikState.hasFailed ? "failed" : "idle"
          }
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
        {(["x", "y", "z"] as const).map((axis) => (
          <div key={axis} style={{ marginBottom: 12 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 4,
              }}
            >
              <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
                Target {axis.toUpperCase()}
              </label>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#7F77DD",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {ikState.targetPosition[axis].toFixed(2)}m
              </span>
            </div>
            <input
              type="range"
              min={axis === "x" ? -3 : axis === "y" ? -2 : -1}
              max={axis === "x" ? 3 : axis === "y" ? 2 : 3}
              step={0.05}
              value={ikState.targetPosition[axis]}
              onChange={(e) => {
                setTargetPosition(axis, Number(e.target.value));
                setAttempted(false);
              }}
              style={{ width: "100%" }}
            />
          </div>
        ))}

        <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
          <button
            onClick={handleSolve}
            disabled={ikState.isRunning}
            style={{
              flex: 1,
              padding: "10px 0",
              borderRadius: 9,
              border: "none",
              background: "linear-gradient(135deg, #7F77DD, #378ADD)",
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
              cursor: ikState.isRunning ? "not-allowed" : "pointer",
              opacity: ikState.isRunning ? 0.6 : 1,
            }}
          >
            {ikState.isRunning ? "Solving..." : "Solve IK"}
          </button>
          {!hasSeenFailure && (
            <button
              onClick={handleTryUnreachable}
              disabled={ikState.isRunning}
              title="Jump the target to an intentionally unreachable position"
              style={{
                padding: "10px 14px",
                borderRadius: 9,
                border: "1px solid rgba(239,68,68,0.35)",
                background: "rgba(239,68,68,0.08)",
                color: "#EF4444",
                fontSize: 12,
                fontWeight: 700,
                cursor: ikState.isRunning ? "not-allowed" : "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Try an Unreachable Target
            </button>
          )}
          <button
            onClick={() => {
              resetIK();
              setAttempted(false);
            }}
            style={{
              padding: "10px 16px",
              borderRadius: 9,
              border: "1px solid rgba(255,255,255,0.15)",
              background: "transparent",
              color: "rgba(255,255,255,0.5)",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Reset
          </button>
        </div>

        {attempted && !ikState.isRunning && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 12px",
              borderRadius: 8,
              fontSize: 12,
              background: ikState.isSolved
                ? "rgba(29,158,117,0.08)"
                : "rgba(239,68,68,0.08)",
              border: `1px solid ${ikState.isSolved ? "rgba(29,158,117,0.25)" : "rgba(239,68,68,0.25)"}`,
              color: ikState.isSolved ? "#1D9E75" : "#EF4444",
            }}
          >
            {ikState.isSolved
              ? `✓ Converged in ${ikState.iterations} iterations — position error ${ikState.positionError.toFixed(4)}m`
              : ikState.hasFailed
                ? "✗ Failed to converge — this target may be outside the arm's reachable workspace. Try adjusting the sliders."
                : ""}
          </div>
        )}

        <div
          style={{
            marginTop: 12,
            padding: "12px 14px",
            borderRadius: 8,
            background: "rgba(127,119,221,0.06)",
            border: "1px solid rgba(127,119,221,0.2)",
            fontSize: 12,
            color: "rgba(255,255,255,0.6)",
            lineHeight: 1.7,
          }}
        >
          <strong style={{ color: "#fff" }}>Two-part task:</strong>
          <br />
          1. {hasSeenFailure ? "✓" : "○"} First, click &quot;Try an Unreachable
          Target&quot; to see a genuine IK failure — this is expected and
          intentional, not an error.
          <br />
          2. {matchesAssignedTarget && ikState.isSolved ? "✓" : "○"} Then set
          the target to approximately X={ASSIGNED_TARGET.x}, Y=
          {ASSIGNED_TARGET.y}, Z={ASSIGNED_TARGET.z} using the sliders, and
          click &quot;Solve IK&quot; to converge on it.
        </div>
      </div>
    </div>
  );
}
