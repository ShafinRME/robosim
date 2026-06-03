/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useRef, useCallback } from "react";
import { RobotConfig } from "@/types/robot";
import {
  computeDynamics,
  computeVelocities,
  computeAccelerations,
  DynamicsResult,
  AngleSnapshot,
} from "@/lib/dynamicsCalculator";

// ─── Default Result ───────────────────────────────────────────────────────────

function makeDefaultResult(n: number): DynamicsResult {
  return {
    joints: Array.from({ length: n }, () => ({
      velocity: 0,
      acceleration: 0,
      torque: 0,
      velocityRatio: 0,
      accelRatio: 0,
      torqueRatio: 0,
      velocityOk: true,
      accelOk: true,
      torqueOk: true,
    })),
    worstVelocityJoint: 0,
    worstTorqueJoint: 0,
    hasVelocityViolation: false,
    hasTorqueViolation: false,
    totalPower: 0,
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UseDynamicsReturn {
  result: DynamicsResult;
  getJointColor: (ratio: number) => string;
  getBarColor: (ratio: number) => string;
}

export function useDynamics(
  config: RobotConfig,
  anglesDeg: number[],
): UseDynamicsReturn {
  const n = config.joints.length;
  const [result, setResult] = useState<DynamicsResult>(makeDefaultResult(n));

  // Rolling snapshot buffer — last 2 samples
  const snapshotBuffer = useRef<AngleSnapshot[]>([]);
  const prevVelocities = useRef<number[]>(new Array(n).fill(0));
  const prevSnapshotTime = useRef<number>(0);

  // Always-fresh refs
  const anglesRef = useRef(anglesDeg);
  const configRef = useRef(config);

  useEffect(() => {
    anglesRef.current = anglesDeg;
    configRef.current = config;
  }, [anglesDeg, config]);

  // Reset on robot switch
  useEffect(() => {
    snapshotBuffer.current = [];
    prevVelocities.current = new Array(config.joints.length).fill(0);
    setResult(makeDefaultResult(config.joints.length));
  }, [config.id]);

  // Main dynamics loop — 100ms interval
  useEffect(() => {
    const interval = setInterval(() => {
      const now = performance.now();
      const currentAngles = [...anglesRef.current];
      const cfg = configRef.current;

      // Add new snapshot
      const newSnapshot: AngleSnapshot = {
        angles: currentAngles,
        timestamp: now,
      };

      const buffer = snapshotBuffer.current;
      buffer.push(newSnapshot);

      // Keep only last 2 snapshots
      if (buffer.length > 2) buffer.shift();

      // Need at least 2 snapshots to compute velocity
      if (buffer.length < 2) return;

      const prev = buffer[0];
      const curr = buffer[1];

      // Compute velocity from snapshot diff
      const velocities = computeVelocities(curr, prev);

      // Compute acceleration from velocity diff
      const dt = (now - prevSnapshotTime.current) / 1000;
      const accelerations = computeAccelerations(
        velocities,
        prevVelocities.current,
        dt,
      );

      prevVelocities.current = velocities;
      prevSnapshotTime.current = now;

      try {
        const dynamics = computeDynamics(
          cfg,
          currentAngles,
          velocities,
          accelerations,
        );
        setResult(dynamics);
      } catch {
        // Silently ignore edge cases during robot switch
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  // ─── UI Helpers ──────────────────────────────────────────────────────────────

  const getJointColor = useCallback((ratio: number): string => {
    if (ratio >= 1.0) return "#EF4444"; // exceeded — red
    if (ratio >= 0.75) return "#FBBF24"; // warning — amber
    return "#1D9E75"; // safe — green
  }, []);

  const getBarColor = useCallback((ratio: number): string => {
    if (ratio >= 1.0) return "#EF4444";
    if (ratio >= 0.75) return "#FBBF24";
    return "#7F77DD"; // purple for normal bars
  }, []);

  return {
    result,
    getJointColor,
    getBarColor,
  };
}
