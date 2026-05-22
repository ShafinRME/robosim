import { useState, useCallback, useRef } from "react";
import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { solveIK, IKTarget, IKResult, DEFAULT_IK_CONFIG } from "@/lib/ikSolver";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface IKState {
  isRunning: boolean;
  isSolved: boolean;
  hasFailed: boolean;
  iterations: number;
  positionError: number;
  orientationError: number;
  targetPosition: { x: number; y: number; z: number };
  targetRotation: { x: number; y: number; z: number }; // degrees
}

const DEFAULT_STATE: IKState = {
  isRunning: false,
  isSolved: false,
  hasFailed: false,
  iterations: 0,
  positionError: 0,
  orientationError: 0,
  targetPosition: { x: 2.452, y: -0.575, z: -0.017 },
  targetRotation: { x: 90, y: 0, z: 0 },
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useIKSolver(
  config: RobotConfig,
  currentAngles: number[], // live joint angles in degrees
  onSolved: (newAngles: number[]) => void, // callback → update arm
) {
  const [ikState, setIkState] = useState<IKState>(DEFAULT_STATE);
  const animFrameRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);

  // ─── Update target fields ──────────────────────────────────────────────────

  const setTargetPosition = useCallback(
    (axis: "x" | "y" | "z", value: number) => {
      setIkState((prev) => ({
        ...prev,
        targetPosition: { ...prev.targetPosition, [axis]: value },
        isSolved: false,
        hasFailed: false,
      }));
    },
    [],
  );

  const setTargetRotation = useCallback(
    (axis: "x" | "y" | "z", value: number) => {
      setIkState((prev) => ({
        ...prev,
        targetRotation: { ...prev.targetRotation, [axis]: value },
        isSolved: false,
        hasFailed: false,
      }));
    },
    [],
  );

  // ─── Stop any running animation ────────────────────────────────────────────

  const stopIK = useCallback(() => {
    isRunningRef.current = false;
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIkState((prev) => ({ ...prev, isRunning: false }));
  }, []);

  // ─── Solve IK ─────────────────────────────────────────────────────────────
  // Runs the solver synchronously but animates the result by
  // interpolating from current angles → solved angles over ~40 frames.

  const solveIKTarget = useCallback(() => {
    // Stop previous run if any
    stopIK();
    isRunningRef.current = true;

    setIkState((prev) => ({
      ...prev,
      isRunning: true,
      isSolved: false,
      hasFailed: false,
    }));

    // Build IKTarget from state snapshot
    const snapshot = ikState;
    const target: IKTarget = {
      position: new THREE.Vector3(
        snapshot.targetPosition.x,
        snapshot.targetPosition.y,
        snapshot.targetPosition.z,
      ),
      rotation: new THREE.Euler(
        (snapshot.targetRotation.x * Math.PI) / 180,
        (snapshot.targetRotation.y * Math.PI) / 180,
        (snapshot.targetRotation.z * Math.PI) / 180,
        "XYZ",
      ),
    };

    // Run solver (synchronous — typically < 5ms for 150 iterations)
    const result: IKResult = solveIK(
      target,
      currentAngles,
      config,
      DEFAULT_IK_CONFIG,
    );

    // Update status immediately
    setIkState((prev) => ({
      ...prev,
      iterations: result.iterations,
      positionError: result.positionError,
      orientationError: result.orientationError,
      isSolved: result.success,
      hasFailed: !result.success,
    }));

    // ── Animate: interpolate current → solved over TOTAL_FRAMES ──────────────
    const startAngles = [...currentAngles];
    const endAngles = result.jointAngles;
    const TOTAL_FRAMES = 45;
    let frame = 0;

    const animate = () => {
      if (!isRunningRef.current) return;

      frame++;
      const t = Math.min(frame / TOTAL_FRAMES, 1);
      // Ease in-out cubic
      const ease = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

      const interpolated = startAngles.map(
        (start, i) => start + (endAngles[i] - start) * ease,
      );

      onSolved(interpolated);

      if (frame < TOTAL_FRAMES && isRunningRef.current) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Snap to exact solution at end
        onSolved(endAngles);
        isRunningRef.current = false;
        setIkState((prev) => ({ ...prev, isRunning: false }));
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  }, [config, currentAngles, ikState, onSolved, stopIK]);

  // ─── Reset ────────────────────────────────────────────────────────────────

  const resetIK = useCallback(() => {
    stopIK();
    setIkState(DEFAULT_STATE);
  }, [stopIK]);

  return {
    ikState,
    setTargetPosition,
    setTargetRotation,
    solveIKTarget,
    stopIK,
    resetIK,
  };
}
