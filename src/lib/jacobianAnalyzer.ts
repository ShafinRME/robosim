import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface JacobianAnalysis {
  J: number[][]; // 3×n matrix (rows=xyz, cols=joints)
  columnMagnitudes: number[]; // ||Jᵢ|| per joint
  manipulability: number; // w = sqrt(det(J·Jᵀ))
  conditionNumber: number; // κ = σ_max / σ_min
  rank: number; // estimated rank (0-3)
  isFullRank: boolean; // rank === 3
}

// ─── Cross product ────────────────────────────────────────────────────────────

function cross3(a: number[], b: number[]): number[] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

// ─── Vector magnitude ─────────────────────────────────────────────────────────

function magnitude3(v: number[]): number {
  return Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
}

// ─── Normalize vector ─────────────────────────────────────────────────────────

function normalize3(v: number[]): number[] {
  const mag = magnitude3(v);
  if (mag < 1e-10) return [0, 0, 0];
  return [v[0] / mag, v[1] / mag, v[2] / mag];
}

// ─── Matrix multiply: 3×3 · 3×1 ──────────────────────────────────────────────

function mat3mulVec3(m: number[][], v: number[]): number[] {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}

// ─── Compute J·Jᵀ (3×3) ──────────────────────────────────────────────────────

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

// ─── 3×3 determinant ─────────────────────────────────────────────────────────

function det3x3(m: number[][]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

// ─── Power iteration — largest eigenvalue of symmetric 3×3 ───────────────────

function powerIteration(m: number[][], iterations = 20): number {
  let v = [1, 1, 1];
  for (let i = 0; i < iterations; i++) {
    const mv = mat3mulVec3(m, v);
    const mag = magnitude3(mv);
    if (mag < 1e-12) return 0;
    v = [mv[0] / mag, mv[1] / mag, mv[2] / mag];
  }
  const mv = mat3mulVec3(m, v);
  return Math.abs(v[0] * mv[0] + v[1] * mv[1] + v[2] * mv[2]);
}

// ─── Inverse power iteration — smallest eigenvalue ───────────────────────────

function inverseIteration(m: number[][], iterations = 20): number {
  // Add small regularization to ensure invertibility
  const reg = 1e-6;
  const mr = [
    [m[0][0] + reg, m[0][1], m[0][2]],
    [m[1][0], m[1][1] + reg, m[1][2]],
    [m[2][0], m[2][1], m[2][2] + reg],
  ];

  // Compute inverse of 3×3 via adjugate / det
  const d = det3x3(mr);
  if (Math.abs(d) < 1e-12) return 0;

  const inv = [
    [
      (mr[1][1] * mr[2][2] - mr[1][2] * mr[2][1]) / d,
      (mr[0][2] * mr[2][1] - mr[0][1] * mr[2][2]) / d,
      (mr[0][1] * mr[1][2] - mr[0][2] * mr[1][1]) / d,
    ],
    [
      (mr[1][2] * mr[2][0] - mr[1][0] * mr[2][2]) / d,
      (mr[0][0] * mr[2][2] - mr[0][2] * mr[2][0]) / d,
      (mr[0][2] * mr[1][0] - mr[0][0] * mr[1][2]) / d,
    ],
    [
      (mr[1][0] * mr[2][1] - mr[1][1] * mr[2][0]) / d,
      (mr[0][1] * mr[2][0] - mr[0][0] * mr[2][1]) / d,
      (mr[0][0] * mr[1][1] - mr[0][1] * mr[1][0]) / d,
    ],
  ];

  // Power iteration on inverse gives largest eigenvalue of inverse
  // = smallest eigenvalue of original
  let v = [1, 1, 1];
  for (let i = 0; i < iterations; i++) {
    const mv = mat3mulVec3(inv, v);
    const mag = magnitude3(mv);
    if (mag < 1e-12) return 0;
    v = [mv[0] / mag, mv[1] / mag, mv[2] / mag];
  }
  const mv = mat3mulVec3(inv, v);
  const lambdaInv = Math.abs(v[0] * mv[0] + v[1] * mv[1] + v[2] * mv[2]);
  return lambdaInv > 1e-12 ? 1 / lambdaInv : 0;
}

// ─── Build Jacobian (position-only, 3×n) ─────────────────────────────────────

function buildJacobian(config: RobotConfig, anglesDeg: number[]): number[][] {
  const { matrices } = computeFK(config, anglesDeg);
  const n = config.joints.length;
  const identity16 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const allTransforms = [identity16, ...matrices];

  const Te = allTransforms[n];
  const pe = [Te[3], Te[7], Te[11]];

  const J: number[][] = [];

  for (let i = 0; i < n; i++) {
    const T = allTransforms[i];
    const z = [T[2], T[6], T[10]];
    const p = [T[3], T[7], T[11]];
    const jointType = config.joints[i].jointType ?? "revolute";

    if (jointType === "revolute") {
      const dp = [pe[0] - p[0], pe[1] - p[1], pe[2] - p[2]];
      J.push(cross3(z, dp));
    } else {
      J.push([...z]);
    }
  }

  return J;
}

// ─── Estimate rank ────────────────────────────────────────────────────────────

function estimateRank(JJt: number[][], threshold = 0.001): number {
  const eigenMax = powerIteration(JJt);
  if (eigenMax < threshold) return 0;

  const det = det3x3(JJt);
  const trace = JJt[0][0] + JJt[1][1] + JJt[2][2];

  if (Math.abs(det) > threshold * eigenMax * trace) return 3;

  // Check if 2D subspace exists
  if (trace > threshold) return 2;

  return 1;
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function analyzeJacobian(
  config: RobotConfig,
  anglesDeg: number[],
): JacobianAnalysis {
  try {
    const J = buildJacobian(config, anglesDeg);
    const n = config.joints.length;

    // Column magnitudes
    const columnMagnitudes = J.map((col) => magnitude3(col));

    // J·Jᵀ
    const JJt = computeJJt(J);

    // Manipulability
    const det = det3x3(JJt);
    const manipulability = Math.sqrt(Math.max(0, det));

    // Condition number
    const sigmaMax = Math.sqrt(Math.max(0, powerIteration(JJt)));
    const sigmaMin = Math.sqrt(Math.max(0, inverseIteration(JJt)));
    const conditionNumber = sigmaMin > 1e-6 ? sigmaMax / sigmaMin : 999.0;

    // Rank
    const rank = estimateRank(JJt);

    return {
      J,
      columnMagnitudes,
      manipulability,
      conditionNumber: parseFloat(Math.min(999, conditionNumber).toFixed(2)),
      rank,
      isFullRank: rank === 3,
    };
  } catch {
    const n = config.joints.length;
    return {
      J: Array.from({ length: n }, () => [0, 0, 0]),
      columnMagnitudes: new Array(n).fill(0),
      manipulability: 0,
      conditionNumber: 999,
      rank: 0,
      isFullRank: false,
    };
  }
}
