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
  targetRotation: { x: number; y: number; z: number };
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
  currentAngles: number[],
  onSolved: (newAngles: number[]) => void,
) {
  const [ikState, setIkState] = useState<IKState>(DEFAULT_STATE);
  const animFrameRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);

  // ── onAnimationComplete callback ref ──────────────────────────────────────
  // External systems (pick-place sequencer) can subscribe to animation done
  const onAnimationCompleteRef = useRef<(() => void) | null>(null);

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

  const stopIK = useCallback(() => {
    isRunningRef.current = false;
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIkState((prev) => ({ ...prev, isRunning: false }));
  }, []);

  const solveIKTarget = useCallback(
    (
      overrideTarget?: { x: number; y: number; z: number },
      overrideRotation?: { x: number; y: number; z: number },
    ) => {
      stopIK();
      isRunningRef.current = true;

      // isSolved stays FALSE until animation completes
      setIkState((prev) => ({
        ...prev,
        isRunning: true,
        isSolved: false,
        hasFailed: false,
      }));

      // Use override target if provided, else read from state
      const pos = overrideTarget ?? ikState.targetPosition;
      const rot = overrideRotation ?? ikState.targetRotation;

      const target: IKTarget = {
        position: new THREE.Vector3(pos.x, pos.y, pos.z),
        rotation: new THREE.Euler(
          (rot.x * Math.PI) / 180,
          (rot.y * Math.PI) / 180,
          (rot.z * Math.PI) / 180,
          "XYZ",
        ),
      };

      const result: IKResult = solveIK(
        target,
        currentAngles,
        config,
        DEFAULT_IK_CONFIG,
      );

      if (!result.success) {
        // Failed — no animation needed
        setIkState((prev) => ({
          ...prev,
          isRunning: false,
          isSolved: false,
          hasFailed: true,
          iterations: result.iterations,
          positionError: result.positionError,
          orientationError: result.orientationError,
        }));
        isRunningRef.current = false;
        return;
      }

      // Animate current → solved over TOTAL_FRAMES
      const startAngles = [...currentAngles];
      const endAngles = result.jointAngles;
      const TOTAL_FRAMES = 45;
      let frame = 0;

      const animate = () => {
        if (!isRunningRef.current) return;

        frame++;
        const t = Math.min(frame / TOTAL_FRAMES, 1);
        const ease = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

        const interpolated = startAngles.map(
          (start, i) => start + (endAngles[i] - start) * ease,
        );
        onSolved(interpolated);

        if (frame < TOTAL_FRAMES && isRunningRef.current) {
          animFrameRef.current = requestAnimationFrame(animate);
        } else {
          // Animation complete — NOW mark as solved
          onSolved(endAngles);
          isRunningRef.current = false;
          setIkState((prev) => ({
            ...prev,
            isRunning: false,
            isSolved: true, // ← only true AFTER animation done
            hasFailed: false,
            iterations: result.iterations,
            positionError: result.positionError,
            orientationError: result.orientationError,
          }));
          // Notify external subscribers (pick-place sequencer)
          onAnimationCompleteRef.current?.();
        }
      };

      animFrameRef.current = requestAnimationFrame(animate);
    },
    [config, currentAngles, ikState, onSolved, stopIK],
  );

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
    onAnimationCompleteRef, // exposed for sequencer
  };
}
