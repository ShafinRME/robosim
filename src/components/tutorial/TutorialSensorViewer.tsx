/* eslint-disable react-hooks/immutability */
"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRobotArm } from "@/hooks/useRobotArm";
import {
  computeProximitySensor,
  computeEncoderReadings,
  ProximitySensorConfig,
} from "@/lib/sensorSimulator";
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

// Verified reachable UR5 target (same coordinate class validated in
// Tutorial 4: distance from origin = sqrt(1.9^2+0.9^2+0.5^2) ≈ 2.16m,
// safely inside the ~2.45m combined reach). Tighter 0.12m range than
// Tutorial 3/4's tolerances — genuinely requires all 6 joints precisely
// positioned, not a rough approach.
const PROXIMITY_TARGET = { x: 1.9, y: 0.9, z: 0.5, label: "Target" };
const PROXIMITY_RANGE = 0.12;
const PROXIMITY_CONFIG: ProximitySensorConfig = {
  range: PROXIMITY_RANGE,
  targets: [PROXIMITY_TARGET],
};

// Quantization-error threshold, in degrees. Noise is fixed at 0 for this
// computation specifically to isolate the quantization concept from random
// sensor noise — grading a random variable would make pass/fail flaky.
const ERROR_THRESHOLD_DEG = 3;
const REQUIRED_MAX_BITS = 5; // student must lower resolution this far or further

interface TutorialSensorViewerProps {
  onBothCompleteChange?: (bothComplete: boolean) => void;
}

export default function TutorialSensorViewer({
  onBothCompleteChange,
}: TutorialSensorViewerProps) {
  const { angles, anglesRef, initArm, updateAngle } = useRobotArm(UR5);
  const [encoderBits, setEncoderBits] = useState(12);

  // ── Part A: proximity ──────────────────────────────────────────────────
  const proximityReading = useMemo(
    () => computeProximitySensor(UR5, angles, PROXIMITY_CONFIG),
    [angles],
  );
  const [foundDetection, setFoundDetection] = useState(false);
  if (proximityReading.isDetecting && !foundDetection) setFoundDetection(true);

  // ── Part B: encoder quantization ───────────────────────────────────────
  // noiseStddevDeg=0 deliberately — isolates pure quantization error from
  // random Gaussian noise, so the task is graded on a deterministic,
  // reproducible value rather than something that could flip pass/fail
  // between identical-looking attempts.
  const encoderReadings = useMemo(
    () => computeEncoderReadings(UR5, angles, encoderBits, 0),
    [angles, encoderBits],
  );
  const j1Error = Math.abs(encoderReadings[0]?.errorDeg ?? 0);
  const [foundQuantizationError, setFoundQuantizationError] = useState(false);
  const meetsQuantizationTask =
    encoderBits <= REQUIRED_MAX_BITS && j1Error >= ERROR_THRESHOLD_DEG;
  if (meetsQuantizationTask && !foundQuantizationError)
    setFoundQuantizationError(true);

  const bothComplete = foundDetection && foundQuantizationError;
  const reportedRef = useState({ last: false })[0];
  if (bothComplete !== reportedRef.last) {
    reportedRef.last = bothComplete;
    onBothCompleteChange?.(bothComplete);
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
          ikTarget={PROXIMITY_TARGET}
          ikStatus={proximityReading.isDetecting ? "solved" : "idle"}
          proximityTargets={[PROXIMITY_TARGET]}
          proximityActive={true}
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
        {/* Part A */}
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 8,
            background: foundDetection
              ? "rgba(29,158,117,0.08)"
              : "rgba(127,119,221,0.06)",
            border: `1px solid ${foundDetection ? "rgba(29,158,117,0.3)" : "rgba(127,119,221,0.2)"}`,
            marginBottom: 14,
          }}
        >
          <div
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,0.5)",
              marginBottom: 2,
            }}
          >
            Part A — Proximity Detection (range: {PROXIMITY_RANGE}m)
          </div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: foundDetection ? "#1D9E75" : "#7F77DD",
            }}
          >
            Distance: {proximityReading.nearestDistance.toFixed(3)}m{" "}
            {foundDetection ? "✓ Detected" : ""}
          </div>
        </div>

        {UR5.joints.map((joint, i) => (
          <div key={i} style={{ marginBottom: 8 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 3,
              }}
            >
              <label style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
                J{i + 1}: {joint.name}
              </label>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#7F77DD" }}>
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

        {/* Part B */}
        <div
          style={{
            marginTop: 16,
            paddingTop: 14,
            borderTop: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 8,
              background: foundQuantizationError
                ? "rgba(29,158,117,0.08)"
                : "rgba(127,119,221,0.06)",
              border: `1px solid ${foundQuantizationError ? "rgba(29,158,117,0.3)" : "rgba(127,119,221,0.2)"}`,
              marginBottom: 10,
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.5)",
                marginBottom: 2,
              }}
            >
              Part B — J1 Encoder Quantization Error (target: ≥
              {ERROR_THRESHOLD_DEG}° at ≤{REQUIRED_MAX_BITS}-bit resolution)
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: foundQuantizationError ? "#1D9E75" : "#7F77DD",
              }}
            >
              Error: {j1Error.toFixed(2)}° at {encoderBits}-bit{" "}
              {foundQuantizationError ? "✓" : ""}
            </div>
          </div>

          <label
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,0.55)",
              display: "block",
              marginBottom: 4,
            }}
          >
            Encoder Resolution: {encoderBits} bits ({Math.pow(2, encoderBits)}{" "}
            counts/rev)
          </label>
          <input
            type="range"
            min={2}
            max={12}
            value={encoderBits}
            onChange={(e) => setEncoderBits(Number(e.target.value))}
            style={{ width: "100%" }}
          />
        </div>

        <p
          style={{
            fontSize: 12,
            marginTop: 14,
            color: "rgba(255,255,255,0.4)",
          }}
        >
          Two-part task: (A) position all 6 joints precisely enough for the
          proximity sensor to detect the target within its tight{" "}
          {PROXIMITY_RANGE}m range. (B) lower J1&apos;s encoder resolution and
          find an angle that lands <em>between</em> quantization steps — this
          maximizes reconstruction error. Think about why a coarser resolution
          (fewer bits) makes some angles far less precisely representable than
          others.
        </p>
      </div>
    </div>
  );
}
