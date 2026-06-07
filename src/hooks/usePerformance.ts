/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useRef, useCallback } from "react";
import { RobotConfig } from "@/types/robot";
import { DynamicsResult } from "@/lib/dynamicsCalculator";
import {
  CycleTimeTracker,
  JointUtilizationTracker,
  SmoothnessTracker,
  PerformanceResult,
  computeTotalTravel,
} from "@/lib/performanceMonitor";

// ─── Hook Interface ───────────────────────────────────────────────────────────

export interface UsePerformanceReturn {
  result: PerformanceResult;
  recordCycle: () => void;
  resetAll: () => void;
}

// ─── Default Result ───────────────────────────────────────────────────────────

function makeDefault(n: number): PerformanceResult {
  return {
    cycleTime: {
      lastCycleMs: 0,
      minCycleMs: 0,
      avgCycleMs: 0,
      maxCycleMs: 0,
      cycleCount: 0,
    },
    utilization: {
      utilizationPct: new Array(n).fill(0),
      minSeen: new Array(n).fill(0),
      maxSeen: new Array(n).fill(0),
    },
    smoothness: {
      jerkPerJoint: new Array(n).fill(0),
      smoothnessScore: 100,
      rating: "Excellent",
    },
    sessionDurationMs: 0,
    totalAnglesTraveled: new Array(n).fill(0),
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePerformance(
  config: RobotConfig,
  anglesDeg: number[],
  dynamicsResult: DynamicsResult,
): UsePerformanceReturn {
  const n = config.joints.length;
  const [result, setResult] = useState<PerformanceResult>(makeDefault(n));

  // Tracker instances in refs — mutable, not tracked by React
  const cycleTracker = useRef(new CycleTimeTracker());
  const utilizationTracker = useRef(
    new JointUtilizationTracker(
      config.joints.map((j) => ({ min: j.min, max: j.max })),
    ),
  );
  const smoothnessTracker = useRef(new SmoothnessTracker());

  // Always-fresh refs
  const anglesRef = useRef(anglesDeg);
  const dynamicsRef = useRef(dynamicsResult);
  const prevAnglesRef = useRef(anglesDeg);
  const totalTravelRef = useRef(new Array(n).fill(0));

  useEffect(() => {
    anglesRef.current = anglesDeg;
  }, [anglesDeg]);
  useEffect(() => {
    dynamicsRef.current = dynamicsResult;
  }, [dynamicsResult]);

  // Reset on robot switch
  useEffect(() => {
    const limits = config.joints.map((j) => ({ min: j.min, max: j.max }));
    cycleTracker.current.reset();
    utilizationTracker.current.reset(limits);
    smoothnessTracker.current.reset();
    totalTravelRef.current = new Array(config.joints.length).fill(0);
    prevAnglesRef.current = new Array(config.joints.length).fill(0);
    setResult(makeDefault(config.joints.length));
  }, [config.id, config.joints]);

  // ─── Main monitoring loop — 100ms ─────────────────────────────────────────

  useEffect(() => {
    const interval = setInterval(() => {
      const now = performance.now();
      const angles = anglesRef.current;
      const dynamics = dynamicsRef.current;
      const velocities = dynamics.joints.map((j) => j.velocity);

      // Record into trackers
      utilizationTracker.current.record(angles);
      smoothnessTracker.current.record(velocities, now);

      // Accumulate total travel
      const travel = computeTotalTravel(prevAnglesRef.current, angles);
      totalTravelRef.current = totalTravelRef.current.map(
        (t, i) => t + (travel[i] ?? 0),
      );
      prevAnglesRef.current = [...angles];

      // Build result
      const cycleResult = cycleTracker.current.getResult();
      const utilizationResult = utilizationTracker.current.getResult();
      const smoothnessResult = smoothnessTracker.current.getResult(
        angles.length,
      );
      const sessionMs = cycleTracker.current.getSessionDurationMs();

      setResult({
        cycleTime: cycleResult,
        utilization: utilizationResult,
        smoothness: smoothnessResult,
        sessionDurationMs: sessionMs,
        totalAnglesTraveled: totalTravelRef.current.map((t) =>
          parseFloat(t.toFixed(1)),
        ),
      });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  // ─── Record cycle (called from page.tsx on waypoint complete) ─────────────

  const recordCycle = useCallback(() => {
    cycleTracker.current.recordCycle();
  }, []);

  // ─── Reset all trackers ────────────────────────────────────────────────────

  const resetAll = useCallback(() => {
    const limits = config.joints.map((j) => ({ min: j.min, max: j.max }));
    cycleTracker.current.reset();
    utilizationTracker.current.reset(limits);
    smoothnessTracker.current.reset();
    totalTravelRef.current = new Array(config.joints.length).fill(0);
    prevAnglesRef.current = [...anglesRef.current];
    setResult(makeDefault(config.joints.length));
  }, [config.joints]);

  return { result, recordCycle, resetAll };
}
