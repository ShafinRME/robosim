import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ───────────────────────────────────────────────────────────────────

export type SingularityType = "none" | "wrist" | "elbow" | "shoulder";

export interface SingularityResult {
  manipulability: number; // w = sqrt(det(J·Jᵀ))
  isSingular: boolean; // w < SINGULAR_THRESHOLD
  isWarning: boolean; // w < WARNING_THRESHOLD
  type: SingularityType;
  severity: number; // 0.0 (safe) → 1.0 (fully singular)
  affectedJoints: number[];
  avoidanceNudge: number[]; // Δθ in degrees
}

// ─── Thresholds ──────────────────────────────────────────────────────────────

const SINGULAR_THRESHOLD = 0.05;
const WARNING_THRESHOLD = 0.8;
const NUDGE_MAGNITUDE = 0.8; // degrees

// ─── Cross Product ────────────────────────────────────────────────────────────

function cross3(a: number[], b: number[]): number[] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

// ─── Matrix Multiply: J·Jᵀ (3×3) ─────────────────────────────────────────────

function computeJJt(J: number[][]): number[][] {
  const n = J.length;
  const result = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < n; i++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        result[r][c] += J[i][r] * J[i][c];
      }
    }
  }
  return result;
}

// ─── 3×3 Determinant ─────────────────────────────────────────────────────────

function det3x3(m: number[][]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

// ─── Manipulability Index ─────────────────────────────────────────────────────

function computeManipulability(J: number[][]): number {
  const JJt = computeJJt(J);
  const d = det3x3(JJt);
  return Math.sqrt(Math.max(0, d));
}

// ─── Jacobian Builder (Position only, 3×n) ───────────────────────────────────

// 📚 CONCEPT:
// transforms[0] = identity (base frame)
// transforms[1..n] = cumulative DH transforms from computeFK
// For revolute joint i:  Jᵢ = zᵢ₋₁ × (pₑ - pᵢ₋₁)
// For prismatic joint i: Jᵢ = zᵢ₋₁

function buildJacobian(config: RobotConfig, anglesDeg: number[]): number[][] {
  const { matrices } = computeFK(config, anglesDeg);
  const n = config.joints.length;

  // Prepend identity as T00 (base frame)
  const identity16 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const allTransforms = [identity16, ...matrices]; // length = n+1

  // End-effector position from last transform
  const Te = allTransforms[n];
  const pe = [Te[3], Te[7], Te[11]];

  const J: number[][] = [];

  for (let i = 0; i < n; i++) {
    // Frame i-1 (the frame BEFORE joint i)
    const T = allTransforms[i];

    // z-axis of frame i-1:
    // Row-major flat 4x4: col 2 = indices [2, 6, 10]
    const z = [T[2], T[6], T[10]];

    // Origin of frame i-1
    const p = [T[3], T[7], T[11]];

    const jointType = config.joints[i].jointType ?? "revolute";

    if (jointType === "revolute") {
      const dp = [pe[0] - p[0], pe[1] - p[1], pe[2] - p[2]];
      J.push(cross3(z, dp));
    } else {
      J.push([...z]);
    }
  }

  return J; // n × 3
}

// ─── Singularity Type Classifier ─────────────────────────────────────────────

// 📚 CONCEPT:
// WRIST:    J5 ≈ 0°  → J4 and J6 become co-axial
// ELBOW:    J3 ≈ 0° or ±180° → fully extended or folded
// SHOULDER: fallback when neither wrist nor elbow

function classifySingularity(
  anglesDeg: number[],
  manipulability: number,
): { type: SingularityType; affectedJoints: number[] } {
  if (manipulability >= WARNING_THRESHOLD) {
    return { type: "none", affectedJoints: [] };
  }

  const j3 = Math.abs(anglesDeg[2] ?? 0);
  const j5 = Math.abs(anglesDeg[4] ?? 0);

  if (j5 < 12) {
    return { type: "wrist", affectedJoints: [3, 4, 5] };
  }
  if (j3 < 15 || j3 > 165) {
    return { type: "elbow", affectedJoints: [1, 2] };
  }
  return { type: "shoulder", affectedJoints: [0, 1] };
}

// ─── Null-space Avoidance Nudge ───────────────────────────────────────────────

// 📚 CONCEPT:
// Push affected joints toward their mid-range position.
// Mid-range = (min + max) / 2 for each joint.
// This is a simplified null-space gradient projection.

function computeAvoidanceNudge(
  config: RobotConfig,
  anglesDeg: number[],
  affectedJoints: number[],
): number[] {
  const nudge = new Array(config.joints.length).fill(0);
  for (const idx of affectedJoints) {
    const joint = config.joints[idx];
    const mid = (joint.min + joint.max) / 2;
    const curr = anglesDeg[idx] ?? 0;
    nudge[idx] = (mid > curr ? 1 : -1) * NUDGE_MAGNITUDE;
  }
  return nudge;
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export function detectSingularity(
  config: RobotConfig,
  anglesDeg: number[],
): SingularityResult {
  // Skip singularity detection for robots with fewer than 3 DOF
  // or the planar 3DOF (no meaningful Jacobian rank loss)
  const skipIds = ["planar3dof", "scara"];
  if (config.dof < 3 || skipIds.includes(config.id)) {
    return {
      manipulability: 1.0,
      isSingular: false,
      isWarning: false,
      type: "none",
      severity: 0,
      affectedJoints: [],
      avoidanceNudge: new Array(config.joints.length).fill(0),
    };
  }
  const J = buildJacobian(config, anglesDeg);
  const manipulability = computeManipulability(J);

  const isSingular = manipulability < SINGULAR_THRESHOLD;
  const isWarning = manipulability < WARNING_THRESHOLD;

  const { type, affectedJoints } =
    config.id === "ur5"
      ? classifySingularity(anglesDeg, manipulability)
      : {
          type:
            manipulability < WARNING_THRESHOLD
              ? ("shoulder" as SingularityType)
              : ("none" as SingularityType),
          affectedJoints:
            manipulability < WARNING_THRESHOLD
              ? config.joints.map((_, i) => i)
              : [],
        };

  const severity = isWarning
    ? Math.max(0, 1 - manipulability / WARNING_THRESHOLD)
    : 0;

  const avoidanceNudge = isWarning
    ? computeAvoidanceNudge(config, anglesDeg, affectedJoints)
    : new Array(config.joints.length).fill(0);

  return {
    manipulability,
    isSingular,
    isWarning,
    type,
    severity,
    affectedJoints,
    avoidanceNudge,
  };
}
