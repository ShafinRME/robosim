/* eslint-disable react-hooks/refs */
import { useState, useCallback, useRef } from "react";
import { RobotConfig } from "@/types/robot";
import * as THREE from "three";
import { solveIK, IKTarget } from "@/lib/ikSolver";
import {
  generateTrajectory,
  sampleTrajectory,
  TrajectoryType,
  MultiJointTrajectory,
} from "@/lib/trajectoryPlanner";
import { Waypoint } from "@/hooks/useWaypoints";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TrajectoryState {
  isRunning: boolean;
  currentWaypointIndex: number;
  totalWaypoints: number;
  progress: number; // 0-1 overall
  currentProgress: number; // 0-1 for current segment
  trajectoryType: TrajectoryType;
  speedMultiplier: number; // 0.25x to 4x
  segmentDuration: number; // seconds per waypoint segment
}

const DEFAULT_STATE: TrajectoryState = {
  isRunning: false,
  currentWaypointIndex: -1,
  totalWaypoints: 0,
  progress: 0,
  currentProgress: 0,
  trajectoryType: "minimum_jerk",
  speedMultiplier: 1.0,
  segmentDuration: 2.0,
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useTrajectory(
  config: RobotConfig,
  currentAngles: number[],
  onUpdate: (angles: number[]) => void,
) {
  const [state, setState] = useState<TrajectoryState>(DEFAULT_STATE);

  const isRunningRef = useRef(false);
  const animFrameRef = useRef<number | null>(null);
  const currentAnglesRef = useRef<number[]>(currentAngles);

  // Keep angles in sync
  currentAnglesRef.current = currentAngles;

  // ── Settings ──────────────────────────────────────────────────────────────

  const setTrajectoryType = useCallback((type: TrajectoryType) => {
    setState((prev) => ({ ...prev, trajectoryType: type }));
  }, []);

  const setSpeedMultiplier = useCallback((speed: number) => {
    setState((prev) => ({ ...prev, speedMultiplier: speed }));
  }, []);

  const setSegmentDuration = useCallback((duration: number) => {
    setState((prev) => ({ ...prev, segmentDuration: duration }));
  }, []);

  // ── Stop ──────────────────────────────────────────────────────────────────

  const stopTrajectory = useCallback(() => {
    isRunningRef.current = false;
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setState((prev) => ({
      ...prev,
      isRunning: false,
      currentWaypointIndex: -1,
      progress: 0,
      currentProgress: 0,
    }));
  }, []);

  // ── Execute one segment (startAngles → endAngles) ─────────────────────────

  const executeSegment = useCallback(
    (
      traj: MultiJointTrajectory,
      onComplete: () => void,
      totalWaypoints: number,
      waypointIndex: number,
    ) => {
      const startTime = performance.now();
      const duration = traj.duration * 1000; // ms

      const animate = () => {
        if (!isRunningRef.current) return;

        const elapsed = performance.now() - startTime;
        const t = Math.min(elapsed / 1000, traj.duration);
        const progress = Math.min(elapsed / duration, 1);

        // Sample trajectory at current time
        const angles = sampleTrajectory(traj, t);
        onUpdate(angles);
        currentAnglesRef.current = angles;

        // Update state
        const overall = (waypointIndex + progress) / totalWaypoints;

        setState((prev) => ({
          ...prev,
          currentProgress: progress,
          progress: overall,
          currentWaypointIndex: waypointIndex,
        }));

        if (progress < 1 && isRunningRef.current) {
          animFrameRef.current = requestAnimationFrame(animate);
        } else {
          // Snap to exact end position
          const endAngles = sampleTrajectory(traj, traj.duration);
          onUpdate(endAngles);
          currentAnglesRef.current = [...endAngles];

          // Small pause between waypoints (200ms)
          setTimeout(() => {
            if (isRunningRef.current) onComplete();
          }, 200);
        }
      };

      animFrameRef.current = requestAnimationFrame(animate);
    },
    [onUpdate],
  );

  // ── Run full trajectory through all waypoints ─────────────────────────────

  const runTrajectory = useCallback(
    (waypoints: Waypoint[]) => {
      if (waypoints.length === 0) return;
      if (isRunningRef.current) {
        stopTrajectory();
        return;
      }

      isRunningRef.current = true;

      const { trajectoryType, speedMultiplier, segmentDuration } = state;

      const duration = segmentDuration / speedMultiplier;

      setState((prev) => ({
        ...prev,
        isRunning: true,
        totalWaypoints: waypoints.length,
        currentWaypointIndex: 0,
        progress: 0,
      }));

      let wpIndex = 0;

      const executeNext = () => {
        if (!isRunningRef.current) return;
        if (wpIndex >= waypoints.length) {
          // All done
          isRunningRef.current = false;
          setState((prev) => ({
            ...prev,
            isRunning: false,
            currentWaypointIndex: -1,
            progress: 1,
          }));
          return;
        }

        const wp = waypoints[wpIndex];

        // Solve IK for this waypoint
        const result = solveIK(
          {
            position: new THREE.Vector3(wp.x, wp.y, wp.z),
            rotation: new THREE.Euler(0, 0, 0),
          },
          currentAnglesRef.current,
          config,
        );

        const startAngles = [...currentAnglesRef.current];
        const endAngles = result.jointAngles;

        // Generate trajectory
        const traj = generateTrajectory(
          startAngles,
          endAngles,
          duration,
          trajectoryType,
          wpIndex,
        );

        // Execute segment
        executeSegment(
          traj,
          () => {
            wpIndex++;
            executeNext();
          },
          waypoints.length,
          wpIndex,
        );
      };

      executeNext();
    },
    [state, config, executeSegment, stopTrajectory],
  );

  // ── Reset ─────────────────────────────────────────────────────────────────

  const resetTrajectory = useCallback(() => {
    stopTrajectory();
    setState(DEFAULT_STATE);
  }, [stopTrajectory]);

  return {
    trajectoryState: state,
    setTrajectoryType,
    setSpeedMultiplier,
    setSegmentDuration,
    runTrajectory,
    stopTrajectory,
    resetTrajectory,
  };
}
