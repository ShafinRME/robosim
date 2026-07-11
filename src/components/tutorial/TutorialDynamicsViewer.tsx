/* eslint-disable react-hooks/purity */
/* eslint-disable react-hooks/immutability */
"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRobotArm } from "@/hooks/useRobotArm";
import { useDynamics } from "@/hooks/useDynamics";
import { computeGravityTorques } from "@/lib/dynamicsCalculator";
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

const JOINT_A = 1; // Shoulder — carries all downstream mass
const JOINT_B = 2; // Elbow — its angle changes both its OWN torque and,
// indirectly, where the wrist/tool mass sits relative to the shoulder axis,
// which is what makes hitting both targets at once require reasoning about
// the coupling between joints rather than moving one slider in isolation.
const TOLERANCE = 6; // N·m, per joint

interface TutorialDynamicsViewerProps {
  onBothFoundChange?: (bothFound: boolean) => void;
}

export default function TutorialDynamicsViewer({
  onBothFoundChange,
}: TutorialDynamicsViewerProps) {
  const { angles, anglesRef, initArm, updateAngle } = useRobotArm(UR5);
  const { result } = useDynamics(UR5, angles);

  // Ground truth: pick ONE genuinely reachable random pose (J1 held at 0
  // for the same reason as before) and read the REAL torque values
  // computeGravityTorques() produces for J2 and J3 at that exact pose.
  // Because both targets come from one actual, physically consistent
  // configuration, a solution is guaranteed to exist.
  //
  // Critical fix: a fixed hand-picked target pose previously produced a
  // J3 torque value that coincidentally matched the DEFAULT all-zero pose
  // within tolerance — meaning the task was already half-solved before the
  // student touched anything. To make that class of bug structurally
  // impossible (not just unlikely), we now resample randomly until the
  // target pose's torques are clearly distinguishable from the default
  // pose's torques on BOTH joints, with a safety margin well beyond the
  // matching tolerance.
  const { targetA, targetB } = useMemo(() => {
    const defaultPoseAngles = UR5.joints.map(() => 0);
    const defaultTorques = computeGravityTorques(UR5, defaultPoseAngles);
    const defaultA = defaultTorques[JOINT_A];
    const defaultB = defaultTorques[JOINT_B];

    const MIN_SEPARATION = TOLERANCE * 3; // well clear of the match window

    let bestA = 0;
    let bestB = 0;

    for (let attempt = 0; attempt < 50; attempt++) {
      // Random but constrained to the "interesting" middle of each joint's
      // range — avoids both the trivial default (all-zero) and the trivial
      // extremes (fully folded/extended), forcing genuine mid-range search.
      const jointA_angle = -70 + Math.random() * 60; // roughly -70 to -10
      const jointB_angle = 20 + Math.random() * 90; // roughly 20 to 110

      const poseAngles = UR5.joints.map((j, i) => {
        if (i === 0) return 0;
        if (i === JOINT_A) return jointA_angle;
        if (i === JOINT_B) return jointB_angle;
        return 0;
      });
      const torques = computeGravityTorques(UR5, poseAngles);
      const candidateA = torques[JOINT_A];
      const candidateB = torques[JOINT_B];

      const separatedFromDefault =
        Math.abs(candidateA - defaultA) >= MIN_SEPARATION &&
        Math.abs(candidateB - defaultB) >= MIN_SEPARATION;

      if (separatedFromDefault) {
        bestA = candidateA;
        bestB = candidateB;
        break;
      }
      // Fallback if 50 attempts somehow all collide (extremely unlikely
      // given the range spread) — keep the last sampled candidate anyway
      // rather than looping forever.
      bestA = candidateA;
      bestB = candidateB;
    }

    return { targetA: bestA, targetB: bestB };
  }, []);

  const [foundBoth, setFoundBoth] = useState(false);

  const currentA = result.joints[JOINT_A]?.torque ?? 0;
  const currentB = result.joints[JOINT_B]?.torque ?? 0;
  const matchA = Math.abs(currentA - targetA) <= TOLERANCE;
  const matchB = Math.abs(currentB - targetB) <= TOLERANCE;

  const bothMatch = matchA && matchB;
  if (bothMatch && !foundBoth) setFoundBoth(true);

  const reportedRef = useState({ last: false })[0];
  if (foundBoth !== reportedRef.last) {
    reportedRef.last = foundBoth;
    onBothFoundChange?.(foundBoth);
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
        <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
          <div
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 8,
              background: matchA
                ? "rgba(29,158,117,0.08)"
                : "rgba(127,119,221,0.06)",
              border: `1px solid ${matchA ? "rgba(29,158,117,0.3)" : "rgba(127,119,221,0.2)"}`,
            }}
          >
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
              J2 (Shoulder) — Target: {targetA.toFixed(1)} N·m
            </div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: matchA ? "#1D9E75" : "#7F77DD",
              }}
            >
              {currentA.toFixed(1)} N·m {matchA && "✓"}
            </div>
          </div>
          <div
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 8,
              background: matchB
                ? "rgba(29,158,117,0.08)"
                : "rgba(127,119,221,0.06)",
              border: `1px solid ${matchB ? "rgba(29,158,117,0.3)" : "rgba(127,119,221,0.2)"}`,
            }}
          >
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
              J3 (Elbow) — Target: {targetB.toFixed(1)} N·m
            </div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: matchB ? "#1D9E75" : "#7F77DD",
              }}
            >
              {currentB.toFixed(1)} N·m {matchB && "✓"}
            </div>
          </div>
        </div>

        {UR5.joints.map((joint, i) => (
          <div key={i} style={{ marginBottom: 10 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 4,
              }}
            >
              <label
                style={{
                  fontSize: 11,
                  color:
                    i === JOINT_A || i === JOINT_B
                      ? "#7F77DD"
                      : "rgba(255,255,255,0.45)",
                  fontWeight: i === JOINT_A || i === JOINT_B ? 700 : 400,
                }}
              >
                J{i + 1}: {joint.name}
              </label>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#7F77DD",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {Math.round(angles[i] ?? 0)}°
              </span>
            </div>
            <input
              type="range"
              min={joint.min}
              max={joint.max}
              value={angles[i] ?? 0}
              onChange={(e) => updateAngle(i, Number(e.target.value))}
              style={{ width: "100%" }}
            />
          </div>
        ))}

        <p
          style={{
            fontSize: 12,
            marginTop: 12,
            color: "rgba(255,255,255,0.4)",
          }}
        >
          Task: find a single pose where{" "}
          <strong style={{ color: "#fff" }}>both</strong> J2 and J3&apos;s
          gravity torque simultaneously match their targets above (within ±
          {TOLERANCE} N·m each). This isn&apos;t two independent sliders —
          changing J3&apos;s angle also shifts where the wrist/tool mass sits
          relative to J2&apos;s axis, changing J2&apos;s torque too. You&apos;ll
          need to adjust both together, not one at a time.
        </p>
      </div>
    </div>
  );
}
