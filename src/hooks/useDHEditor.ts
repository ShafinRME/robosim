/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useCallback, useEffect } from "react";
import { RobotConfig } from "@/types/robot";

// ─── DH Parameter keys ────────────────────────────────────────────────────────

export type DHParamKey = "a" | "d" | "alpha" | "theta";

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UseDHEditorReturn {
  editableConfig: RobotConfig;
  updateDHParam: (jointIndex: number, param: DHParamKey, value: number) => void;
  resetToFactory: () => void;
  exportAsJSON: () => void;
  hasEdits: boolean;
}

// ─── Safe value ranges per DH parameter ──────────────────────────────────────
// a: link length — must be positive, max 5m (already ×3 scaled)
// d: joint offset — can be negative (prismatic), max ±5m
// alpha: twist angle — must be within ±2π (one full rotation)
// theta: joint offset — must be within ±2π

function clampDHValue(param: DHParamKey, value: number): number {
  switch (param) {
    case "a":
      return Math.max(0, Math.min(5.0, value)); // 0 to 5m
    case "d":
      return Math.max(-5.0, Math.min(5.0, value)); // -5m to 5m
    case "alpha":
      return Math.max(-Math.PI * 2, Math.min(Math.PI * 2, value)); // ±2π rad
    case "theta":
      return Math.max(-Math.PI * 2, Math.min(Math.PI * 2, value)); // ±2π rad
    default:
      return value;
  }
}

export function useDHEditor(activeConfig: RobotConfig): UseDHEditorReturn {
  // Deep clone helper
  const deepClone = useCallback((config: RobotConfig): RobotConfig => {
    return {
      ...config,
      joints: config.joints.map((joint) => ({
        ...joint,
        dhParams: { ...joint.dhParams },
      })),
    };
  }, []);

  const [editableConfig, setEditableConfig] = useState<RobotConfig>(() =>
    deepClone(activeConfig),
  );

  const [factoryConfig, setFactoryConfig] = useState<RobotConfig>(() =>
    deepClone(activeConfig),
  );

  const [hasEdits, setHasEdits] = useState(false);

  // Sync when robot switches
  useEffect(() => {
    const cloned = deepClone(activeConfig);
    setEditableConfig(cloned);
    setFactoryConfig(deepClone(activeConfig));
    setHasEdits(false);
  }, [activeConfig.id, activeConfig, deepClone]);

  // ─── Update one DH parameter ──────────────────────────────────────────────

  const updateDHParam = useCallback(
    (jointIndex: number, param: DHParamKey, value: number) => {
      if (isNaN(value) || !isFinite(value)) return;

      // Clamp to safe ranges per parameter type
      const clamped = clampDHValue(param, value);

      setEditableConfig((prev) => {
        const next = deepClone(prev);
        next.joints[jointIndex].dhParams[param] = clamped;
        return next;
      });

      setHasEdits(true);
    },
    [deepClone],
  );

  // ─── Reset to factory defaults ────────────────────────────────────────────

  const resetToFactory = useCallback(() => {
    setEditableConfig(deepClone(factoryConfig));
    setHasEdits(false);
  }, [factoryConfig, deepClone]);

  // ─── Export as JSON ───────────────────────────────────────────────────────

  const exportAsJSON = useCallback(() => {
    const table = editableConfig.joints.map((joint, i) => ({
      joint: i + 1,
      name: joint.name,
      a: joint.dhParams.a,
      d: joint.dhParams.d,
      alpha: joint.dhParams.alpha,
      theta: joint.dhParams.theta,
    }));

    const json = JSON.stringify(
      { robot: editableConfig.name, dh_parameters: table },
      null,
      2,
    );

    navigator.clipboard
      .writeText(json)
      .then(() => alert("DH parameters copied to clipboard!"))
      .catch(() => alert("Copy failed — check browser permissions"));
  }, [editableConfig]);

  return {
    editableConfig,
    updateDHParam,
    resetToFactory,
    exportAsJSON,
    hasEdits,
  };
}
