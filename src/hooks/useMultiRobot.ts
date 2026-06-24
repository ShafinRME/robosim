import { useState, useCallback, useRef } from "react";
import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import {
  RobotInstance,
  createRobotInstance,
  SPAWN_OFFSETS,
} from "@/lib/multiRobotManager";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MultiRobotState {
  instances: RobotInstance[];
  activeInstanceId: string | null;
  isMultiMode: boolean; // false = single robot mode (default)
}

export interface UseMultiRobotReturn {
  multiState: MultiRobotState;
  isMultiMode: boolean;
  activeInstance: RobotInstance | null;
  addRobot: (config: RobotConfig) => void;
  removeRobot: (instanceId: string) => void;
  selectRobot: (instanceId: string) => void;
  setInstanceAngles: (instanceId: string, angles: number[]) => void;
  setInstancePosition: (instanceId: string, pos: THREE.Vector3) => void;
  toggleMultiMode: () => void;
  clearAll: () => void;
  syncActiveAngles: (angles: number[]) => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useMultiRobot(
  primaryConfig: RobotConfig,
  primaryAngles: number[],
): UseMultiRobotReturn {
  const [multiState, setMultiState] = useState<MultiRobotState>({
    instances: [],
    activeInstanceId: null,
    isMultiMode: false,
  });

  const instanceCountRef = useRef(0);

  // ── Toggle multi mode ─────────────────────────────────────────

  const toggleMultiMode = useCallback(() => {
    setMultiState((prev) => {
      if (prev.isMultiMode) {
        // Turning OFF — clear all instances
        return {
          instances: [],
          activeInstanceId: null,
          isMultiMode: false,
        };
      } else {
        // Turning ON — add primary robot as first instance
        instanceCountRef.current = 0;
        const primary = createRobotInstance(primaryConfig, 0, 0);
        primary.angles = [...primaryAngles];
        primary.isActive = true;
        instanceCountRef.current = 1;
        return {
          instances: [primary],
          activeInstanceId: primary.instanceId,
          isMultiMode: true,
        };
      }
    });
  }, [primaryConfig, primaryAngles]);

  // ── Add robot ─────────────────────────────────────────────────

  const addRobot = useCallback((config: RobotConfig) => {
    setMultiState((prev) => {
      if (!prev.isMultiMode) return prev;
      if (prev.instances.length >= SPAWN_OFFSETS.length) return prev;

      const slotIndex = prev.instances.length;
      const instance = createRobotInstance(
        config,
        slotIndex,
        instanceCountRef.current,
      );
      instanceCountRef.current += 1;

      return {
        ...prev,
        instances: [...prev.instances, instance],
      };
    });
  }, []);

  // ── Remove robot ──────────────────────────────────────────────

  const removeRobot = useCallback((instanceId: string) => {
    setMultiState((prev) => {
      if (!prev.isMultiMode) return prev;

      // Can't remove the last instance
      if (prev.instances.length <= 1) return prev;

      const remaining = prev.instances.filter(
        (i) => i.instanceId !== instanceId,
      );

      // If we removed the active instance, activate the first remaining
      let newActiveId = prev.activeInstanceId;
      if (prev.activeInstanceId === instanceId) {
        newActiveId = remaining[0]?.instanceId ?? null;
        remaining[0].isActive = true;
      }

      return {
        ...prev,
        instances: remaining,
        activeInstanceId: newActiveId,
      };
    });
  }, []);

  // ── Select robot ──────────────────────────────────────────────

  const selectRobot = useCallback((instanceId: string) => {
    setMultiState((prev) => ({
      ...prev,
      activeInstanceId: instanceId,
      instances: prev.instances.map((i) => ({
        ...i,
        isActive: i.instanceId === instanceId,
      })),
    }));
  }, []);

  // ── Set instance angles (freeze ghost) ────────────────────────

  const setInstanceAngles = useCallback(
    (instanceId: string, angles: number[]) => {
      setMultiState((prev) => ({
        ...prev,
        instances: prev.instances.map((i) =>
          i.instanceId === instanceId ? { ...i, angles: [...angles] } : i,
        ),
      }));
    },
    [],
  );

  // ── Sync active instance angles from main arm ─────────────────
  // Called every frame from page.tsx to keep active instance in sync

  const syncActiveAngles = useCallback((angles: number[]) => {
    setMultiState((prev) => {
      if (!prev.isMultiMode || !prev.activeInstanceId) return prev;
      return {
        ...prev,
        instances: prev.instances.map((i) =>
          i.instanceId === prev.activeInstanceId
            ? { ...i, angles: [...angles] }
            : i,
        ),
      };
    });
  }, []);

  // ── Set instance position ─────────────────────────────────────

  const setInstancePosition = useCallback(
    (instanceId: string, pos: THREE.Vector3) => {
      setMultiState((prev) => ({
        ...prev,
        instances: prev.instances.map((i) =>
          i.instanceId === instanceId ? { ...i, position: pos.clone() } : i,
        ),
      }));
    },
    [],
  );

  // ── Clear all ─────────────────────────────────────────────────

  const clearAll = useCallback(() => {
    instanceCountRef.current = 0;
    setMultiState({
      instances: [],
      activeInstanceId: null,
      isMultiMode: false,
    });
  }, []);

  // ── Derived ───────────────────────────────────────────────────

  const activeInstance =
    multiState.instances.find(
      (i) => i.instanceId === multiState.activeInstanceId,
    ) ?? null;

  return {
    multiState,
    isMultiMode: multiState.isMultiMode,
    activeInstance,
    addRobot,
    removeRobot,
    selectRobot,
    setInstanceAngles,
    setInstancePosition,
    toggleMultiMode,
    clearAll,
    syncActiveAngles,
  };
}
