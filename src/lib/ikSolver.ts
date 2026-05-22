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
  perturbationDeg: number;
  orientationWeight: number;
}

export const DEFAULT_IK_CONFIG: IKConfig = {
  maxIterations: 1000,
  positionTolerance: 0.05,
  orientationTolerance: 95.0,
  damping: 0.5,
  stepSize: 0.4,
  perturbationDeg: 0.5,
  orientationWeight: 0.001,
};

// ─── FK wrapper ───────────────────────────────────────────────────────────────

function getFKPose(
  config: RobotConfig,
  anglesDeg: number[],
): [number, number, number, number, number, number] {
  const { pose } = computeFK(config, anglesDeg);
  return [pose.x, pose.y, pose.z, pose.roll, pose.pitch, pose.yaw];
}

// ─── Position error ───────────────────────────────────────────────────────────

function positionError(
  current: [number, number, number, number, number, number],
  target: [number, number, number, number, number, number],
): number {
  const dx = target[0] - current[0];
  const dy = target[1] - current[1];
  const dz = target[2] - current[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// ─── Orientation error (degrees) ─────────────────────────────────────────────

function orientationError(
  current: [number, number, number, number, number, number],
  target: [number, number, number, number, number, number],
): number {
  let dr = target[3] - current[3];
  let dp = target[4] - current[4];
  let dy = target[5] - current[5];
  // Wrap to [-180, 180]
  while (dr > 180) dr -= 360;
  while (dr < -180) dr += 360;
  while (dp > 180) dp -= 360;
  while (dp < -180) dp += 360;
  while (dy > 180) dy -= 360;
  while (dy < -180) dy += 360;
  return Math.sqrt(dr * dr + dp * dp + dy * dy);
}

// ─── Full 6D error vector ─────────────────────────────────────────────────────

function computeErrorVector(
  current: [number, number, number, number, number, number],
  target: [number, number, number, number, number, number],
  orientationWeight: number,
): number[] {
  // Position error (metres)
  const ex = target[0] - current[0];
  const ey = target[1] - current[1];
  const ez = target[2] - current[2];

  // Orientation error (degrees → scaled by weight)
  let er = target[3] - current[3];
  let ep = target[4] - current[4];
  let eyw = target[5] - current[5];

  while (er > 180) er -= 360;
  while (er < -180) er += 360;
  while (ep > 180) ep -= 360;
  while (ep < -180) ep += 360;
  while (eyw > 180) eyw -= 360;
  while (eyw < -180) eyw += 360;

  return [
    ex,
    ey,
    ez,
    er * orientationWeight,
    ep * orientationWeight,
    eyw * orientationWeight,
  ];
}

// ─── Numerical Jacobian (6 × n) ───────────────────────────────────────────────

function computeJacobian(
  config: RobotConfig,
  anglesDeg: number[],
  currentPose: [number, number, number, number, number, number],
  deltaDeg: number,
  orientationWeight: number,
): number[][] {
  const n = anglesDeg.length;
  const J: number[][] = Array.from({ length: 6 }, () => new Array(n).fill(0));

  for (let j = 0; j < n; j++) {
    const perturbed = [...anglesDeg];
    perturbed[j] += deltaDeg;
    const perturbedPose = getFKPose(config, perturbed);

    // Position rows
    J[0][j] = (perturbedPose[0] - currentPose[0]) / deltaDeg;
    J[1][j] = (perturbedPose[1] - currentPose[1]) / deltaDeg;
    J[2][j] = (perturbedPose[2] - currentPose[2]) / deltaDeg;

    // Orientation rows (wrap + weight)
    let dr = perturbedPose[3] - currentPose[3];
    let dp = perturbedPose[4] - currentPose[4];
    let dy = perturbedPose[5] - currentPose[5];

    while (dr > 180) dr -= 360;
    while (dr < -180) dr += 360;
    while (dp > 180) dp -= 360;
    while (dp < -180) dp += 360;
    while (dy > 180) dy -= 360;
    while (dy < -180) dy += 360;

    J[3][j] = (dr * orientationWeight) / deltaDeg;
    J[4][j] = (dp * orientationWeight) / deltaDeg;
    J[5][j] = (dy * orientationWeight) / deltaDeg;
  }

  return J;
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

// ─── Damped Least Squares (6×6) ───────────────────────────────────────────────

function dampedLeastSquares(
  J: number[][],
  err: number[],
  lambda: number,
): number[] | null {
  const Jt = transpose(J);
  const JJt = matMul(J, Jt);
  for (let i = 0; i < 6; i++) JJt[i][i] += lambda;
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

// ─── Single run from one start config ────────────────────────────────────────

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

  for (let iter = 0; iter < cfg.maxIterations; iter++) {
    iterations = iter + 1;

    const current = getFKPose(config, angles);
    posErr = positionError(current, target);
    oriErr = orientationError(current, target);

    // Track best position solution
    if (posErr < bestPosErr) {
      bestPosErr = posErr;
      bestAngles = [...angles];
    }

    // Convergence check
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

    const errVec = computeErrorVector(current, target, cfg.orientationWeight);

    const J = computeJacobian(
      config,
      angles,
      current,
      cfg.perturbationDeg,
      cfg.orientationWeight,
    );

    // Adaptive damping
    const lambda =
      posErr < 0.3
        ? cfg.damping * 5
        : posErr < 1.0
          ? cfg.damping * 2
          : cfg.damping;

    const dTheta = dampedLeastSquares(J, errVec, lambda);
    if (!dTheta) break;

    // Adaptive step
    const step =
      posErr < 0.3
        ? cfg.stepSize * 0.2
        : posErr < 1.0
          ? cfg.stepSize * 0.6
          : cfg.stepSize;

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

  const startConfigs: number[][] = [
    [...initialJointAngles],
    new Array(n).fill(0),
    [0, -90, 0, 0, 0, 0].slice(0, n),
    [0, -90, 90, 0, 0, 0].slice(0, n),
    [0, -90, 90, -90, 0, 0].slice(0, n),
    [0, -45, 90, -45, 0, 0].slice(0, n),
    [0, -120, 90, 0, 0, 0].slice(0, n),
    [0, -120, 120, 0, 0, 0].slice(0, n),
    [10, -90, 90, 0, 0, 0].slice(0, n),
    [-10, -90, 90, 0, 0, 0].slice(0, n),
    [20, -90, 90, 0, 0, 0].slice(0, n),
    [-20, -90, 90, 0, 0, 0].slice(0, n),
    [0, -60, 60, -60, 0, 0].slice(0, n),
    [0, -150, 90, 0, 0, 0].slice(0, n),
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

    if (result.success) return result;

    if (result.positionError < bestResult.positionError) {
      bestResult = result;
    }
  }

  // Fine-tune if close
  if (bestResult.positionError < 0.3) {
    const refined = runIKFromStart(
      bestResult.jointAngles,
      targetTuple,
      config,
      {
        ...cfg,
        damping: 0.05,
        stepSize: 0.05,
        maxIterations: 300,
      },
    );
    if (refined.positionError < bestResult.positionError) {
      if (refined.positionError < cfg.positionTolerance) {
        return { ...refined, success: true };
      }
      return refined;
    }
  }

  return bestResult;
}
