import { useState, useCallback, useRef } from "react";
import { RobotConfig } from "@/types/robot";
import { computeFK } from "@/lib/forwardKinematics";
import {
  detectCollisions,
  CollisionResult,
  CollisionConfig,
  DEFAULT_COLLISION_CONFIG,
} from "@/lib/collisionDetector";

export interface CollisionState {
  result: CollisionResult;
  isChecking: boolean;
}

const DEFAULT_STATE: CollisionState = {
  result: {
    hasCollision: false,
    type: "none",
    message: "Clear",
    severity: "none",
  },
  isChecking: false,
};

export function useCollision(
  config: RobotConfig,
  collisionConfig: Partial<CollisionConfig> = {},
) {
  const [collisionState, setCollisionState] =
    useState<CollisionState>(DEFAULT_STATE);

  const cfg = { ...DEFAULT_COLLISION_CONFIG, ...collisionConfig };
  const frameRef = useRef<number | null>(null);

  // ── Check collision for given joint angles ────────────────────────────────

  const checkCollision = useCallback(
    (anglesDeg: number[]) => {
      if (config.joints.length === 0) return;

      // Run FK to get intermediate matrices
      const { matrices } = computeFK(config, anglesDeg);

      // Detect collisions
      const result = detectCollisions(matrices, cfg);

      setCollisionState({
        result,
        isChecking: false,
      });

      return result;
    },
    [config, cfg],
  );

  // ── Throttled check — runs max once per animation frame ──────────────────
  // Use this when calling from slider onChange to avoid too many checks

  const checkCollisionThrottled = useCallback(
    (anglesDeg: number[]): void => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
      frameRef.current = requestAnimationFrame(() => {
        checkCollision(anglesDeg);
        frameRef.current = null;
      });
    },
    [checkCollision],
  );

  // ── Reset collision state ─────────────────────────────────────────────────

  const resetCollision = useCallback(() => {
    setCollisionState(DEFAULT_STATE);
  }, []);

  return {
    collisionState,
    checkCollision,
    checkCollisionThrottled,
    resetCollision,
  };
}
