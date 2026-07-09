"use client";

import dynamic from "next/dynamic";
import { useRobotArm } from "@/hooks/useRobotArm";
import { useDHEditor } from "@/hooks/useDHEditor";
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

interface TutorialDHViewerProps {
  // Reports the live total reach (sum of all three link lengths) up to the
  // parent lesson on every edit, for inclusion in the graded submission.
  onReachChange?: (reach: number) => void;
}

// Target total arm reach (a1+a2+a3), in meters, after editing Joint 2's
// link length. Exported so the parent lesson reuses the same bounds rather
// than duplicating magic numbers in two places.
export const TARGET_REACH_MIN = 3.85;
export const TARGET_REACH_MAX = 3.95;

export default function TutorialDHViewer({
  onReachChange,
}: TutorialDHViewerProps) {
  // Same two-hook composition the main simulator page uses: useDHEditor
  // produces editableConfig, which feeds directly into useRobotArm — DH
  // edits (a, d, alpha) reflect in the live 3D arm without a manual remount.
  const { editableConfig, updateDHParam, hasEdits, resetToFactory } =
    useDHEditor(PLANAR_3DOF);
  const { anglesRef, initArm } = useRobotArm(editableConfig);

  const joint2A = editableConfig.joints[1].dhParams.a;
  const totalReach = editableConfig.joints.reduce(
    (sum, j) => sum + j.dhParams.a,
    0,
  );
  const inRange =
    totalReach >= TARGET_REACH_MIN && totalReach <= TARGET_REACH_MAX;

  const handleJoint2AChange = (value: number) => {
    updateDHParam(1, "a", value);
    const newTotal =
      editableConfig.joints[0].dhParams.a +
      value +
      editableConfig.joints[2].dhParams.a;
    onReachChange?.(newTotal);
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
          config={editableConfig}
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
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 10,
            fontSize: 12,
            color: "rgba(255,255,255,0.5)",
          }}
        >
          <span>
            Joint 1 (a): {editableConfig.joints[0].dhParams.a.toFixed(2)}m —
            fixed
          </span>
          <span>
            Joint 3 (a): {editableConfig.joints[2].dhParams.a.toFixed(2)}m —
            fixed
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 10,
          }}
        >
          <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
            Joint 2 Link Length (a₂) — edit this to hit the target reach
          </label>
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "#7F77DD",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {joint2A.toFixed(2)}m
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={3}
          step={0.05}
          value={joint2A}
          onChange={(e) => handleJoint2AChange(Number(e.target.value))}
          style={{ width: "100%", marginBottom: 14 }}
        />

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
            Total Reach (a₁ + a₂ + a₃)
          </span>
          <span
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: inRange ? "#1D9E75" : "#fff",
            }}
          >
            {totalReach.toFixed(2)}m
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
            ? "✓ Task complete — total reach matches the target of 3.9m."
            : `Task: edit Joint 2's link length so the total reach (a₁+a₂+a₃) is approximately 3.9m (target range ${TARGET_REACH_MIN}–${TARGET_REACH_MAX}m). Currently: ${totalReach.toFixed(2)}m.`}
        </p>

        {hasEdits && (
          <button
            onClick={resetToFactory}
            style={{
              marginTop: 12,
              padding: "6px 14px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.15)",
              background: "transparent",
              color: "rgba(255,255,255,0.5)",
              fontSize: 11,
              cursor: "pointer",
            }}
          >
            Reset to Factory DH Values
          </button>
        )}
      </div>
    </div>
  );
}
