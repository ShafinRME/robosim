/* eslint-disable react-hooks/immutability */
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRobotArm } from "@/hooks/useRobotArm";
import { useSingularity } from "@/hooks/useSingularity";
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

interface TutorialSingularityViewerProps {
  // Reports task completion — true only once the student has triggered
  // BOTH a wrist singularity (J5≈0°) and an elbow singularity (J3≈0°/180°)
  // in the same session, proving they understand both physical causes
  // rather than stumbling into one and stopping.
  onBothFoundChange?: (bothFound: boolean) => void;
}

export default function TutorialSingularityViewer({
  onBothFoundChange,
}: TutorialSingularityViewerProps) {
  const { angles, anglesRef, initArm, updateAngle } = useRobotArm(UR5);
  const { result, getStatusColor, getStatusLabel, getTypeLabel } =
    useSingularity(UR5, angles);

  const [foundWrist, setFoundWrist] = useState(false);
  const [foundElbow, setFoundElbow] = useState(false);

  // Detection runs on a 100ms throttled interval inside useSingularity —
  // we just watch its output and latch each type once genuinely seen,
  // rather than requiring the student to hold the pose at submit time.
  if (result.isSingular || result.isWarning) {
    if (result.type === "wrist" && !foundWrist) setFoundWrist(true);
    if (result.type === "elbow" && !foundElbow) setFoundElbow(true);
  }

  const bothFound = foundWrist && foundElbow;
  const reportedRef = useState({ last: false })[0];
  if (bothFound !== reportedRef.last) {
    reportedRef.last = bothFound;
    onBothFoundChange?.(bothFound);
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
          singularityAffectedJoints={result.affectedJoints}
          singularitySeverity={result.severity}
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
            alignItems: "center",
            marginBottom: 14,
            padding: "8px 12px",
            borderRadius: 8,
            background: `${getStatusColor()}15`,
            border: `1px solid ${getStatusColor()}40`,
          }}
        >
          <span
            style={{ fontSize: 12, fontWeight: 700, color: getStatusColor() }}
          >
            {getStatusLabel()}
          </span>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
            {getTypeLabel(result.type)} · Manipulability:{" "}
            {result.manipulability.toFixed(3)}
          </span>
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
              <label style={{ fontSize: 11, color: "rgba(255,255,255,0.55)" }}>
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

        <div
          style={{
            display: "flex",
            gap: 8,
            marginTop: 14,
            paddingTop: 12,
            borderTop: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: 8,
              background: foundWrist
                ? "rgba(29,158,117,0.1)"
                : "rgba(255,255,255,0.02)",
              border: `1px solid ${foundWrist ? "rgba(29,158,117,0.3)" : "rgba(255,255,255,0.08)"}`,
              fontSize: 11,
              color: foundWrist ? "#1D9E75" : "rgba(255,255,255,0.4)",
              textAlign: "center",
            }}
          >
            {foundWrist ? "✓" : "○"} Wrist Singularity Found
          </div>
          <div
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: 8,
              background: foundElbow
                ? "rgba(29,158,117,0.1)"
                : "rgba(255,255,255,0.02)",
              border: `1px solid ${foundElbow ? "rgba(29,158,117,0.3)" : "rgba(255,255,255,0.08)"}`,
              fontSize: 11,
              color: foundElbow ? "#1D9E75" : "rgba(255,255,255,0.4)",
              textAlign: "center",
            }}
          >
            {foundElbow ? "✓" : "○"} Elbow Singularity Found
          </div>
        </div>

        <p
          style={{
            fontSize: 12,
            marginTop: 12,
            color: "rgba(255,255,255,0.4)",
          }}
        >
          Task: drive the arm into{" "}
          <strong style={{ color: "#fff" }}>both</strong> a wrist singularity
          (hint: think about which joint&apos;s rotation axis aligns with
          another when its angle nears 0°) and an elbow singularity (hint: what
          happens geometrically when the elbow joint is fully extended or fully
          folded?). No numeric targets given — reason from the physical
          geometry.
        </p>
      </div>
    </div>
  );
}
