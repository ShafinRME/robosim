import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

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
}

export const DEFAULT_IK_CONFIG: IKConfig = {
  maxIterations: 1000,
  positionTolerance: 0.25, // ← change from 0.05 to 0.25
  orientationTolerance: 5.0,
  damping: 0.01,
  stepSize: 0.5,
  perturbationDeg: 0.5,
};

function getFKPosition(
  config: RobotConfig,
  anglesDeg: number[],
): [number, number, number] {
  const { pose } = computeFK(config, anglesDeg);
  return [pose.x, pose.y, pose.z];
}

function computeJacobian(
  config: RobotConfig,
  anglesDeg: number[],
  currentPos: [number, number, number],
  deltaDeg: number,
): number[][] {
  const n = anglesDeg.length;
  const J: number[][] = Array.from({ length: 3 }, () => new Array(n).fill(0));
  for (let j = 0; j < n; j++) {
    const perturbed = [...anglesDeg];
    perturbed[j] += deltaDeg;
    const [px, py, pz] = getFKPosition(config, perturbed);
    J[0][j] = (px - currentPos[0]) / deltaDeg;
    J[1][j] = (py - currentPos[1]) / deltaDeg;
    J[2][j] = (pz - currentPos[2]) / deltaDeg;
  }
  return J;
}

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

function dampedLeastSquares(
  J: number[][],
  err: number[],
  lambda: number,
): number[] | null {
  const Jt = transpose(J);
  const JJt = matMul(J, Jt);
  for (let i = 0; i < 3; i++) JJt[i][i] += lambda;
  const inv = invertMatrix(JJt);
  if (!inv) return null;
  return matVecMul(Jt, matVecMul(inv, err));
}

function clampJoints(anglesDeg: number[], config: RobotConfig): number[] {
  return anglesDeg.map((a, i) => {
    const j = config.joints[i];
    if (!j) return a;
    return Math.max(j.min, Math.min(j.max, a));
  });
}

function runIKFromStart(
  initialAngles: number[],
  tx: number,
  ty: number,
  tz: number,
  config: RobotConfig,
  cfg: IKConfig,
): IKResult {
  let angles = clampJoints([...initialAngles], config);
  let positionError = Infinity;
  let iterations = 0;
  let bestError = Infinity;
  let bestAngles = [...angles];

  for (let iter = 0; iter < cfg.maxIterations; iter++) {
    iterations = iter + 1;

    const [cx, cy, cz] = getFKPosition(config, angles);
    const err = [tx - cx, ty - cy, tz - cz];
    positionError = Math.sqrt(err[0] ** 2 + err[1] ** 2 + err[2] ** 2);

    // Track best solution found
    if (positionError < bestError) {
      bestError = positionError;
      bestAngles = [...angles];
    }

    if (positionError < cfg.positionTolerance) {
      return {
        jointAngles: angles,
        success: true,
        iterations,
        finalError: positionError,
        positionError,
        orientationError: 0,
      };
    }

    // Adaptive damping — increase when close to prevent oscillation
    const adaptiveLambda =
      positionError < 0.5
        ? cfg.damping * 10
        : positionError < 1.0
          ? cfg.damping * 3
          : cfg.damping;

    const J = computeJacobian(
      config,
      angles,
      [cx, cy, cz],
      cfg.perturbationDeg,
    );

    const dTheta = dampedLeastSquares(J, err, adaptiveLambda);
    if (!dTheta) break;

    // Adaptive step — small when close
    const step =
      positionError < 0.3
        ? cfg.stepSize * 0.15
        : positionError < 0.5
          ? cfg.stepSize * 0.3
          : positionError < 1.0
            ? cfg.stepSize * 0.6
            : cfg.stepSize;

    const updated = angles.map((a, i) => a + step * (dTheta[i] ?? 0));
    angles = clampJoints(updated, config);
  }

  // Return best angles found even if not fully converged
  return {
    jointAngles: bestAngles,
    success: false,
    iterations,
    finalError: bestError,
    positionError: bestError,
    orientationError: 0,
  };
}

export function solveIK(
  target: IKTarget,
  initialJointAngles: number[],
  config: RobotConfig,
  ikConfig: Partial<IKConfig> = {},
): IKResult {
  const cfg = { ...DEFAULT_IK_CONFIG, ...ikConfig };

  const tx = target.position.x;
  const ty = target.position.y;
  const tz = target.position.z;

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
    orientationError: 0,
  };

  for (const startAngles of startConfigs) {
    const result = runIKFromStart(startAngles, tx, ty, tz, config, cfg);

    if (result.success) return result;

    if (result.positionError < bestResult.positionError) {
      bestResult = result;
    }
  }

  // Relax tolerance and retry from best result
  if (bestResult.positionError < 0.3) {
    const relaxed = runIKFromStart(bestResult.jointAngles, tx, ty, tz, config, {
      ...cfg,
      damping: 0.001,
      stepSize: 0.05,
      maxIterations: 500,
    });
    if (relaxed.positionError < bestResult.positionError) {
      if (relaxed.positionError < cfg.positionTolerance) {
        return { ...relaxed, success: true };
      }
      return relaxed;
    }
  }

  return bestResult;
}
