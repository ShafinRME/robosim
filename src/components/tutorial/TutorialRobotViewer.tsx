"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRobotArm } from "@/hooks/useRobotArm";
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

interface TutorialRobotViewerProps {
  // Reports the current base joint angle up to the parent lesson on every
  // change, so the parent can include it in the submission sent to
  // submitTutorial() for server-side re-verification — not just a trusted
  // client-side "done" flag.
  onAngleChange?: (angle: number) => void;
}

// Target range for the base joint rotation task, in degrees. Exported so
// the parent lesson can reuse the exact same bounds when building the
// submission payload, rather than duplicating magic numbers.
export const TARGET_MIN = 80;
export const TARGET_MAX = 100;

export default function TutorialRobotViewer({
  onAngleChange,
}: TutorialRobotViewerProps) {
  const { angles, anglesRef, initArm, updateAngle } = useRobotArm(UR5);
  const [taskDone, setTaskDone] = useState(false);

  const baseAngle = angles[0] ?? 0;
  const inRange = baseAngle >= TARGET_MIN && baseAngle <= TARGET_MAX;

  const handleSliderChange = (value: number) => {
    updateAngle(0, value);
    onAngleChange?.(value);
    if (!taskDone && value >= TARGET_MIN && value <= TARGET_MAX) {
      setTaskDone(true);
    }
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
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 10,
          }}
        >
          <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
            Base Joint Rotation (this is θ in R<sub>z</sub>(θ) from Section 2)
          </label>
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: inRange ? "#1D9E75" : "#7F77DD",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {Math.round(baseAngle)}°
          </span>
        </div>
        <input
          type="range"
          min={-180}
          max={180}
          value={baseAngle}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          style={{ width: "100%" }}
        />
        <p
          style={{
            fontSize: 12,
            marginTop: 12,
            color: taskDone ? "#1D9E75" : "rgba(255,255,255,0.4)",
          }}
        >
          {taskDone
            ? "✓ Task complete — you rotated the base frame roughly 90°, matching Rz(90°) from Section 2."
            : `Task: rotate the base joint to approximately 90° (target range ${TARGET_MIN}°–${TARGET_MAX}°) and watch every frame after it in the chain move along with it.`}
        </p>
      </div>
    </div>
  );
}
