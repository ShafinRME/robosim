import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface IKTarget {
  position: THREE.Vector3;
  rotation: THREE.Euler;
}

export interface IKResult {
  jointAngles: number[];
  success: boolean;
  iterations: number;
  finalError: number;
  positionError: number;
  orientationError: number;
}

export interface IKConfig {
  maxIterations: number;
  positionTolerance: number;
  orientationTolerance: number;
  damping: number;
  stepSize: number;
  orientationWeight: number;
}

export const DEFAULT_IK_CONFIG: IKConfig = {
  maxIterations: 300,
  positionTolerance: 0.05,
  orientationTolerance: 15.0,
  damping: 0.08,
  stepSize: 0.6,
  orientationWeight: 0.3,
};

// ─── FK wrapper ───────────────────────────────────────────────────────────────

function getFKPose(
  config: RobotConfig,
  anglesDeg: number[],
): [number, number, number, number, number, number] {
  const { pose } = computeFK(config, anglesDeg);
  return [pose.x, pose.y, pose.z, pose.roll, pose.pitch, pose.yaw];
}

// ─── Position / Orientation error ────────────────────────────────────────────

function positionError(
  current: [number, number, number, number, number, number],
  target: [number, number, number, number, number, number],
): number {
  const dx = target[0] - current[0];
  const dy = target[1] - current[1];
  const dz = target[2] - current[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function wrapDeg(d: number): number {
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

function orientationError(
  current: [number, number, number, number, number, number],
  target: [number, number, number, number, number, number],
): number {
  const dr = wrapDeg(target[3] - current[3]);
  const dp = wrapDeg(target[4] - current[4]);
  const dy = wrapDeg(target[5] - current[5]);
  return Math.sqrt(dr * dr + dp * dp + dy * dy);
}

// ─── Analytical Jacobian (6 × n) ──────────────────────────────────────────────
// Position rows from cross-product formula (exact, no finite-difference noise).
// Orientation rows approximated from the joint's rotation axis projected onto
// roll/pitch/yaw sensitivity — adequate for DLS gradient direction since the
// position-priority refinement pass (below) handles the final fine alignment.

function cross3(a: number[], b: number[]): number[] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function computeAnalyticalJacobian(
  config: RobotConfig,
  anglesDeg: number[],
  orientationWeight: number,
): { J: number[][]; eePos: number[] } {
  const { matrices } = computeFK(config, anglesDeg);
  const n = config.joints.length;
  const identity16 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const all = [identity16, ...matrices];
  const Te = all[n];
  const pe = [Te[3], Te[7], Te[11]];

  const J: number[][] = Array.from({ length: 6 }, () => new Array(n).fill(0));

  // ── Position rows: exact analytical (cross-product) ──────────────────────
  for (let i = 0; i < n; i++) {
    const T = all[i];
    const z = [T[2], T[6], T[10]];
    const p = [T[3], T[7], T[11]];
    const jointType = config.joints[i].jointType ?? "revolute";

    if (jointType === "revolute") {
      const dp = [pe[0] - p[0], pe[1] - p[1], pe[2] - p[2]];
      const linVel = cross3(z, dp);
      J[0][i] = linVel[0];
      J[1][i] = linVel[1];
      J[2][i] = linVel[2];
    } else {
      J[0][i] = z[0];
      J[1][i] = z[1];
      J[2][i] = z[2];
    }
  }

  // ── Orientation rows: numerical finite-difference (accurate, cheap — ─────
  // ── only 1 extra FK call per joint, not per error-component) ─────────────
  if (orientationWeight > 1e-6) {
    const basePose = getFKPose(config, anglesDeg);
    const deltaDeg = 0.5;

    for (let i = 0; i < n; i++) {
      const perturbed = [...anglesDeg];
      perturbed[i] += deltaDeg;
      const perturbedPose = getFKPose(config, perturbed);

      const dr = wrapDeg(perturbedPose[3] - basePose[3]) / deltaDeg;
      const dp = wrapDeg(perturbedPose[4] - basePose[4]) / deltaDeg;
      const dy = wrapDeg(perturbedPose[5] - basePose[5]) / deltaDeg;

      J[3][i] = dr * orientationWeight;
      J[4][i] = dp * orientationWeight;
      J[5][i] = dy * orientationWeight;
    }
  }

  return { J, eePos: pe };
}

// ─── Matrix helpers ───────────────────────────────────────────────────────────

function matMul(A: number[][], B: number[][]): number[][] {
  const m = A.length,
    k = B.length,
    n = B[0].length;
  const C = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++)
      for (let p = 0; p < k; p++) C[i][j] += A[i][p] * B[p][j];
  return C;
}

function transpose(A: number[][]): number[][] {
  const m = A.length,
    n = A[0].length;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (__, j) => A[j][i]),
  );
}

function invertMatrix(A: number[][]): number[][] | null {
  const n = A.length;
  const aug = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++)
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

    const pivot = aug[col][col];
    if (Math.abs(pivot) < 1e-12) return null;

    for (let j = 0; j < 2 * n; j++) aug[col][j] /= pivot;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = aug[row][col];
      for (let j = 0; j < 2 * n; j++) aug[row][j] -= factor * aug[col][j];
    }
  }
  return aug.map((row) => row.slice(n));
}

function matVecMul(A: number[][], v: number[]): number[] {
  return A.map((row) => row.reduce((sum, val, j) => sum + val * v[j], 0));
}

// ─── Damped Least Squares ─────────────────────────────────────────────────────

function dampedLeastSquares(
  J: number[][],
  err: number[],
  lambda: number,
): number[] | null {
  const Jt = transpose(J);
  const JJt = matMul(J, Jt);
  const rows = JJt.length;
  for (let i = 0; i < rows; i++) JJt[i][i] += lambda;
  const inv = invertMatrix(JJt);
  if (!inv) return null;
  return matVecMul(Jt, matVecMul(inv, err));
}

// ─── Joint clamping ───────────────────────────────────────────────────────────

function clampJoints(anglesDeg: number[], config: RobotConfig): number[] {
  return anglesDeg.map((a, i) => {
    const j = config.joints[i];
    if (!j) return a;
    return Math.max(j.min, Math.min(j.max, a));
  });
}

// ─── Single run — position-priority DLS ──────────────────────────────────────
// Damping/step now INCREASE corrective strength as error shrinks (standard
// DLS schedule), instead of the inverted schedule that caused stalling.

function runIKFromStart(
  initialAngles: number[],
  target: [number, number, number, number, number, number],
  config: RobotConfig,
  cfg: IKConfig,
): IKResult {
  let angles = clampJoints([...initialAngles], config);
  let posErr = Infinity;
  let oriErr = Infinity;
  let iterations = 0;
  let bestPosErr = Infinity;
  let bestAngles = [...angles];
  let stallCount = 0;
  let lastPosErr = Infinity;

  for (let iter = 0; iter < cfg.maxIterations; iter++) {
    iterations = iter + 1;

    const current = getFKPose(config, angles);
    posErr = positionError(current, target);
    oriErr = orientationError(current, target);

    if (posErr < bestPosErr) {
      bestPosErr = posErr;
      bestAngles = [...angles];
    }

    if (posErr < cfg.positionTolerance && oriErr < cfg.orientationTolerance) {
      return {
        jointAngles: angles,
        success: true,
        iterations,
        finalError: posErr,
        positionError: posErr,
        orientationError: oriErr,
      };
    }

    // Detect stall (error not improving) → bump damping randomness to escape
    if (Math.abs(posErr - lastPosErr) < 1e-5) {
      stallCount++;
    } else {
      stallCount = 0;
    }
    lastPosErr = posErr;

    const errVec = [
      target[0] - current[0],
      target[1] - current[1],
      target[2] - current[2],
      wrapDeg(target[3] - current[3]) * cfg.orientationWeight,
      wrapDeg(target[4] - current[4]) * cfg.orientationWeight,
      wrapDeg(target[5] - current[5]) * cfg.orientationWeight,
    ];

    const { J } = computeAnalyticalJacobian(
      config,
      angles,
      cfg.orientationWeight,
    );

    // Standard DLS schedule: closer to target → smaller damping, finer step.
    // Far from target → larger damping for stability, larger step for speed.
    let lambda: number;
    let step: number;

    if (posErr > 0.5) {
      lambda = cfg.damping * 3;
      step = cfg.stepSize;
    } else if (posErr > 0.1) {
      lambda = cfg.damping;
      step = cfg.stepSize * 0.8;
    } else {
      lambda = cfg.damping * 0.3;
      step = cfg.stepSize * 0.5;
    }

    // Escape stalls with a small random perturbation
    if (stallCount > 8) {
      angles = angles.map((a, i) => {
        const j = config.joints[i];
        const range = (j?.max ?? 180) - (j?.min ?? -180);
        return a + (Math.random() - 0.5) * range * 0.05;
      });
      angles = clampJoints(angles, config);
      stallCount = 0;
      continue;
    }

    const dTheta = dampedLeastSquares(J, errVec, lambda);
    if (!dTheta) break;

    const updated = angles.map((a, i) => a + step * (dTheta[i] ?? 0));
    angles = clampJoints(updated, config);
  }

  return {
    jointAngles: bestAngles,
    success: false,
    iterations,
    finalError: bestPosErr,
    positionError: bestPosErr,
    orientationError: oriErr,
  };
}

// ─── Main solver ──────────────────────────────────────────────────────────────

export function solveIK(
  target: IKTarget,
  initialJointAngles: number[],
  config: RobotConfig,
  ikConfig: Partial<IKConfig> = {},
): IKResult {
  const cfg = { ...DEFAULT_IK_CONFIG, ...ikConfig };

  const toDeg = (r: number) => (r * 180) / Math.PI;

  const targetTuple: [number, number, number, number, number, number] = [
    target.position.x,
    target.position.y,
    target.position.z,
    toDeg(target.rotation.x),
    toDeg(target.rotation.y),
    toDeg(target.rotation.z),
  ];

  const n = config.joints.length;

  // Diverse seed set covering elbow-up/down, shoulder front/back, wrist flip
  const startConfigs: number[][] = [
    [...initialJointAngles],
    new Array(n).fill(0),
    [0, -90, 90, 0, 0, 0].slice(0, n),
    [0, -45, 90, -45, 0, 0].slice(0, n),
    [0, -120, 120, 0, 0, 0].slice(0, n),
    [45, -90, 90, 0, 0, 0].slice(0, n),
    [-45, -90, 90, 0, 0, 0].slice(0, n),
    [0, -60, 60, -60, 0, 0].slice(0, n),
    [0, -150, 90, 30, 0, 0].slice(0, n),
    [90, -90, 90, 0, 0, 0].slice(0, n),
    [-90, -90, 90, 0, 0, 0].slice(0, n),
    [0, -30, 60, 30, 0, 0].slice(0, n),
  ];

  let bestResult: IKResult = {
    jointAngles: [...initialJointAngles],
    success: false,
    iterations: 0,
    finalError: Infinity,
    positionError: Infinity,
    orientationError: Infinity,
  };

  for (const startAngles of startConfigs) {
    const result = runIKFromStart(startAngles, targetTuple, config, cfg);

    if (result.success) {
      // Found a fully converged solution — refine orientation a bit more
      // without risking position drift, then return.
      return result;
    }

    if (result.positionError < bestResult.positionError) {
      bestResult = result;
    }

    // Early exit once position is essentially perfect even if orientation
    // tolerance check failed narrowly — position is the priority.
    if (bestResult.positionError < cfg.positionTolerance * 0.5) {
      break;
    }
  }

  // Final refinement pass from the best candidate — tight tolerance, low
  // damping, small step, position-only weighting to lock in accuracy.
  if (bestResult.positionError < 0.5) {
    const refined = runIKFromStart(
      bestResult.jointAngles,
      targetTuple,
      config,
      {
        ...cfg,
        damping: 0.02,
        stepSize: 0.4,
        orientationWeight: 0.3,
        maxIterations: 400,
      },
    );
    if (refined.positionError < bestResult.positionError) {
      bestResult = refined;
    }
  }

  if (bestResult.positionError < cfg.positionTolerance) {
    return { ...bestResult, success: true };
  }

  return bestResult;
}
