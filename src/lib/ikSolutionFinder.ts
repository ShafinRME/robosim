import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface IKSolution {
  angles: number[]; // joint angles in degrees
  positionError: number; // distance from target (m)
  seedIndex: number; // which seed produced this solution
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_ITERATIONS = 150;
const POSITION_TOL = 0.08; // m — convergence threshold
const DAMPING = 0.05; // DLS damping factor
const STEP_SIZE = 0.4; // joint update scale
const MAX_SOLUTIONS = 5; // max ghost arms to show
const MIN_JOINT_DIST = 15; // deg — min difference to count as distinct solution

// ─── Seed configurations ──────────────────────────────────────────────────────

function getSeeds(config: RobotConfig): number[][] {
  const n = config.joints.length;
  return [
    new Array(n).fill(0), // home
    config.joints.map((j) => (j.min + j.max) * 0.25), // quarter range
    config.joints.map((j) => (j.min + j.max) * 0.75), // three-quarter
    config.joints.map((_, i) => (i % 2 === 0 ? 45 : -45)), // alternating
    config.joints.map((_, i) => (i % 2 === 0 ? -30 : 60)), // alternating 2
    config.joints.map((j) => j.max * 0.5), // half max
  ];
}

// ─── Cross product ────────────────────────────────────────────────────────────

function cross3(a: number[], b: number[]): number[] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

// ─── Matrix multiply 3×3 ─────────────────────────────────────────────────────

function matMul3(A: number[][], b: number[]): number[] {
  return [
    A[0][0] * b[0] + A[0][1] * b[1] + A[0][2] * b[2],
    A[1][0] * b[0] + A[1][1] * b[1] + A[1][2] * b[2],
    A[2][0] * b[0] + A[2][1] * b[1] + A[2][2] * b[2],
  ];
}

// ─── Build position Jacobian (3×n) ────────────────────────────────────────────

function buildJacobian(config: RobotConfig, anglesDeg: number[]): number[][] {
  const { matrices } = computeFK(config, anglesDeg);
  const n = config.joints.length;
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const all = [identity, ...matrices];
  const Te = all[n];
  const pe = [Te[3], Te[7], Te[11]];
  const J: number[][] = [];

  for (let i = 0; i < n; i++) {
    const T = all[i];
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

// ─── DLS IK step ──────────────────────────────────────────────────────────────

function ikStep(
  config: RobotConfig,
  anglesDeg: number[],
  target: [number, number, number],
): { newAngles: number[]; error: number } {
  const { matrices } = computeFK(config, anglesDeg);
  const lastMat = matrices[matrices.length - 1];
  const ee = [lastMat[3], lastMat[7], lastMat[11]];

  const deltaE = [target[0] - ee[0], target[1] - ee[1], target[2] - ee[2]];

  const error = Math.sqrt(deltaE[0] ** 2 + deltaE[1] ** 2 + deltaE[2] ** 2);

  const J = buildJacobian(config, anglesDeg);
  const n = config.joints.length;

  // Compute JJᵀ + λI
  const JJt = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < n; i++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        JJt[r][c] += J[i][r] * J[i][c];
      }
    }
  }
  const lam = DAMPING * DAMPING;
  JJt[0][0] += lam;
  JJt[1][1] += lam;
  JJt[2][2] += lam;

  // Solve JJᵀ · x = deltaE via Cramer's rule (3×3)
  const det =
    JJt[0][0] * (JJt[1][1] * JJt[2][2] - JJt[1][2] * JJt[2][1]) -
    JJt[0][1] * (JJt[1][0] * JJt[2][2] - JJt[1][2] * JJt[2][0]) +
    JJt[0][2] * (JJt[1][0] * JJt[2][1] - JJt[1][1] * JJt[2][0]);

  if (Math.abs(det) < 1e-10) return { newAngles: anglesDeg, error };

  const inv = [
    [
      (JJt[1][1] * JJt[2][2] - JJt[1][2] * JJt[2][1]) / det,
      (JJt[0][2] * JJt[2][1] - JJt[0][1] * JJt[2][2]) / det,
      (JJt[0][1] * JJt[1][2] - JJt[0][2] * JJt[1][1]) / det,
    ],
    [
      (JJt[1][2] * JJt[2][0] - JJt[1][0] * JJt[2][2]) / det,
      (JJt[0][0] * JJt[2][2] - JJt[0][2] * JJt[2][0]) / det,
      (JJt[0][2] * JJt[1][0] - JJt[0][0] * JJt[1][2]) / det,
    ],
    [
      (JJt[1][0] * JJt[2][1] - JJt[1][1] * JJt[2][0]) / det,
      (JJt[0][1] * JJt[2][0] - JJt[0][0] * JJt[2][1]) / det,
      (JJt[0][0] * JJt[1][1] - JJt[0][1] * JJt[1][0]) / det,
    ],
  ];

  const x = matMul3(inv, deltaE);

  // Δθ = Jᵀ · x
  const newAngles = anglesDeg.map((angle, i) => {
    const col = J[i];
    const dTheta = (col[0] * x[0] + col[1] * x[1] + col[2] * x[2]) * STEP_SIZE;
    const joint = config.joints[i];
    const newAngle = angle + (dTheta * 180) / Math.PI;
    return Math.max(joint.min, Math.min(joint.max, newAngle));
  });

  return { newAngles, error };
}

// ─── Check if two solutions are distinct ──────────────────────────────────────

function isDistinct(a: number[], b: number[]): boolean {
  const dist = Math.sqrt(a.reduce((sum, val, i) => sum + (val - b[i]) ** 2, 0));
  return dist > MIN_JOINT_DIST;
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function findMultipleIKSolutions(
  config: RobotConfig,
  target: [number, number, number],
  currentAngles: number[],
): IKSolution[] {
  // Only for UR5 — other robots have limited redundancy
  if (config.id !== "ur5") return [];

  const seeds = getSeeds(config);
  const solutions: IKSolution[] = [];

  for (let s = 0; s < seeds.length; s++) {
    if (solutions.length >= MAX_SOLUTIONS) break;

    let angles = [...seeds[s]];

    // Run IK iterations
    let finalError = Infinity;
    for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
      const { newAngles, error } = ikStep(config, angles, target);
      angles = newAngles;
      finalError = error;
      if (error < POSITION_TOL) break;
    }

    // Check if converged
    if (finalError > POSITION_TOL) continue;

    // Check if distinct from existing solutions
    const isNew = solutions.every((sol) => isDistinct(sol.angles, angles));
    if (!isNew) continue;

    // Also distinct from current robot pose
    if (!isDistinct(currentAngles, angles)) continue;

    solutions.push({
      angles,
      positionError: parseFloat(finalError.toFixed(4)),
      seedIndex: s,
    });
  }

  return solutions;
}
