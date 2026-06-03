/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useRef } from "react";
import { RobotConfig } from "@/types/robot";
import {
  detectSingularity,
  SingularityResult,
  SingularityType,
} from "@/lib/singularityDetector";

// ─── Default Result ───────────────────────────────────────────────────────────

const DEFAULT_RESULT: SingularityResult = {
  manipulability: 1.0,
  isSingular: false,
  isWarning: false,
  type: "none",
  severity: 0,
  affectedJoints: [],
  avoidanceNudge: [],
};

// ─── Hook Interface ───────────────────────────────────────────────────────────

export interface UseSingularityReturn {
  result: SingularityResult;
  isAvoiding: boolean;
  toggleAvoidance: () => void;
  applyNudge: () => number[] | null; // returns new angles or null
  getStatusColor: () => string;
  getStatusLabel: () => string;
  getTypeLabel: (type: SingularityType) => string;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSingularity(
  config: RobotConfig,
  anglesDeg: number[],
): UseSingularityReturn {
  const [result, setResult] = useState<SingularityResult>(DEFAULT_RESULT);
  const [isAvoiding, setIsAvoiding] = useState(false);

  // 📚 CONCEPT:
  // We throttle detection to every 100ms to avoid running
  // expensive Jacobian math on every single render frame.
  // anglesRef lets us always read latest angles in the timer
  // without adding angles to useEffect dependency (avoid loops).

  const anglesRef = useRef(anglesDeg);
  const configRef = useRef(config);

  useEffect(() => {
    anglesRef.current = anglesDeg;
    configRef.current = config;
  }, [anglesDeg, config]);

  // ─── Detection Loop (throttled 100ms) ──────────────────────────────────────

  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const detected = detectSingularity(
          configRef.current,
          anglesRef.current,
        );
        setResult(detected);
      } catch {
        // Silently ignore edge cases (e.g. during robot switch)
        setResult(DEFAULT_RESULT);
      }
    }, 100);

    return () => clearInterval(interval);
  }, []); // runs once, uses refs internally

  // ─── Reset on robot switch ─────────────────────────────────────────────────

  useEffect(() => {
    setResult(DEFAULT_RESULT);
    setIsAvoiding(false);
  }, [config.id]);

  // ─── Toggle Auto-Avoidance ─────────────────────────────────────────────────

  const toggleAvoidance = useCallback(() => {
    setIsAvoiding((prev) => !prev);
  }, []);

  // ─── Apply One Nudge Step ──────────────────────────────────────────────────

  // 📚 CONCEPT:
  // When called, adds avoidanceNudge to current angles.
  // Returns the new angle array so page.tsx can call
  // handleAngleChange() with updated values.
  // Returns null if no nudge is needed.

  const applyNudge = useCallback((): number[] | null => {
    const current = anglesRef.current;
    const nudge = result.avoidanceNudge;

    if (!result.isWarning || nudge.every((n) => n === 0)) return null;

    const newAngles = current.map((angle, i) => {
      const joint = configRef.current.joints[i];
      const nudged = angle + (nudge[i] ?? 0);
      // Clamp to joint limits
      return Math.max(joint.min, Math.min(joint.max, nudged));
    });

    return newAngles;
  }, [result]);

  // ─── UI Helpers ───────────────────────────────────────────────────────────

  const getStatusColor = useCallback((): string => {
    if (result.isSingular) return "#EF4444"; // red
    if (result.isWarning) return "#FBBF24"; // amber
    return "#1D9E75"; // green
  }, [result.isSingular, result.isWarning]);

  const getStatusLabel = useCallback((): string => {
    if (result.isSingular) return "SINGULAR";
    if (result.isWarning) return "WARNING";
    return "SAFE";
  }, [result.isSingular, result.isWarning]);

  const getTypeLabel = useCallback((type: SingularityType): string => {
    switch (type) {
      case "wrist":
        return "Wrist Singularity (J5≈0°)";
      case "elbow":
        return "Elbow Singularity (J3≈0°/180°)";
      case "shoulder":
        return "Shoulder Singularity";
      default:
        return "None";
    }
  }, []);

  return {
    result,
    isAvoiding,
    toggleAvoidance,
    applyNudge,
    getStatusColor,
    getStatusLabel,
    getTypeLabel,
  };
}
