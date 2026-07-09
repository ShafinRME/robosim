"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useRobotArm } from "@/hooks/useRobotArm";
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

interface TutorialFKViewerProps {
  // Reports the live distance-to-target (in meters) up to the parent
  // lesson on every joint change, for inclusion in the graded submission.
  onDistanceChange?: (distance: number) => void;
}

// Target end-effector position, in meters — reachable within the planar
// arm's 3.6m max reach (distance ≈ 2.24m from origin).
export const TARGET_X = 2.0;
export const TARGET_Y = 1.0;
export const TARGET_TOLERANCE = 0.2; // max distance (meters) counted as "reached"

export default function TutorialFKViewer({
  onDistanceChange,
}: TutorialFKViewerProps) {
  const { angles, anglesRef, initArm, updateAngle, endEffectorPose } =
    useRobotArm(PLANAR_3DOF);

  const distance = Math.sqrt(
    (endEffectorPose.x - TARGET_X) ** 2 + (endEffectorPose.y - TARGET_Y) ** 2,
  );
  const inRange = distance <= TARGET_TOLERANCE;

  const handleAngleChange = (index: number, value: number) => {
    updateAngle(index, value);
    // computeFK inside updateAngle already updated endEffectorPose by the
    // time this line runs is NOT guaranteed (state update is async) — so
    // recompute distance from the new angle set directly isn't available
    // here without duplicating FK. Instead we report on the next render via
    // the effect below, which reads the hook's own endEffectorPose state.
  };

  // Report distance whenever endEffectorPose actually updates (post-render,
  // reflects the real computeFK result rather than a stale/optimistic value).
  useEffect(() => {
    onDistanceChange?.(distance);
  }, [endEffectorPose.x, endEffectorPose.y]);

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
          ikTarget={{ x: TARGET_X, y: TARGET_Y, z: 0 }}
          ikStatus={inRange ? "solved" : "idle"}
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
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 14,
            fontSize: 12,
            color: "rgba(255,255,255,0.5)",
          }}
        >
          <span>
            Target: ({TARGET_X.toFixed(1)}, {TARGET_Y.toFixed(1)})
          </span>
          <span
            style={{ color: inRange ? "#1D9E75" : "rgba(255,255,255,0.5)" }}
          >
            Current: ({endEffectorPose.x.toFixed(2)},{" "}
            {endEffectorPose.y.toFixed(2)})
          </span>
        </div>

        {PLANAR_3DOF.joints.map((joint, i) => (
          <div key={i} style={{ marginBottom: 12 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 4,
              }}
            >
              <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
                {joint.name} (θ{i + 1})
              </label>
              <span
                style={{
                  fontSize: 12,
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
              onChange={(e) => handleAngleChange(i, Number(e.target.value))}
              style={{ width: "100%" }}
            />
          </div>
        ))}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 12,
            borderTop: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
            Distance to Target
          </span>
          <span
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: inRange ? "#1D9E75" : "#fff",
            }}
          >
            {distance.toFixed(2)}m
          </span>
        </div>

        <p
          style={{
            fontSize: 12,
            marginTop: 12,
            color: inRange ? "#1D9E75" : "rgba(255,255,255,0.4)",
          }}
        >
          {inRange
            ? "✓ Task complete — end-effector reached the target position."
            : `Task: adjust all three joint angles together to move the end-effector to (${TARGET_X}, ${TARGET_Y}), within ${TARGET_TOLERANCE}m. Currently ${distance.toFixed(2)}m away.`}
        </p>
      </div>
    </div>
  );
}
