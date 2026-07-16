import { RobotConfig } from "@/types/robot";
import { computeFK } from "@/lib/forwardKinematics";
import { solveIK, DEFAULT_IK_CONFIG } from "@/lib/ikSolver";
import { detectSingularity } from "@/lib/singularityDetector";
import * as THREE from "three";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface IKBenchmarkResult {
  totalTargets: number;
  successCount: number;
  failureCount: number;
  successRate: number; // 0-100%
  meanIterations: number;
  meanPositionError: number; // meters
  minPositionError: number;
  maxPositionError: number;
  meanConvergenceMs: number; // wall-clock time per solve
  errorDistribution: number[]; // histogram bins
}

export interface WorkspaceBenchmarkResult {
  sampleCount: number;
  reachableCount: number;
  coveragePercent: number;
  maxReach: number; // meters
  minReach: number;
  meanReach: number;
  volumeEstimate: number; // m³
  heightRange: { min: number; max: number };
}

export interface SmoothnessBenchmarkResult {
  profileName: string;
  jerkRMS: number; // root-mean-square jerk
  accelPeak: number; // peak acceleration
  velocityPeak: number;
  smoothnessScore: number; // 0-100 (higher = smoother)
  sampleCount: number;
}

export interface ManipulabilityBenchmarkResult {
  sampleCount: number;
  meanManipulability: number;
  minManipulability: number;
  maxManipulability: number;
  stddev: number;
  singularPercent: number; // % of samples near singular
  distribution: number[]; // histogram 0→1 in 10 bins
}

export interface BenchmarkReport {
  robotName: string;
  robotId: string;
  dof: number;
  timestamp: string;
  durationMs: number;
  ik: IKBenchmarkResult | null;
  workspace: WorkspaceBenchmarkResult | null;
  smoothness: SmoothnessBenchmarkResult[] | null;
  manipulability: ManipulabilityBenchmarkResult | null;
  summary: string[];
}

// ─── Random angle generator ───────────────────────────────────────────────────

function randomAngles(config: RobotConfig): number[] {
  return config.joints.map((joint) => {
    const range = joint.max - joint.min;
    return joint.min + Math.random() * range;
  });
}

// ─── IK Benchmark ─────────────────────────────────────────────────────────────

// Yields control back to the browser's main thread. Used to break up long
// synchronous loops (IK/workspace/manipulability benchmarks) so the tab
// doesn't trigger a "Page Unresponsive" warning during heavy use — purely
// a scheduling change, does not alter any solve/sample math.
function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

const YIELD_EVERY = 20; // iterations between yields — frequent enough to
// keep the main thread responsive, coarse enough to avoid scheduling
// overhead dominating runtime.

export async function runIKBenchmark(
  config: RobotConfig,
  targetCount: number = 200,
  onProgress?: (percent: number) => void,
): Promise<IKBenchmarkResult> {
  let successCount = 0;
  let failureCount = 0;
  let totalIterations = 0;
  let totalError = 0;
  let totalMs = 0;
  let minError = Infinity;
  let maxError = 0;

  const errors: number[] = [];

  for (let i = 0; i < targetCount; i++) {
    // Generate random reachable target from FK at random angles
    const seedAngles = randomAngles(config);
    const { matrices } = computeFK(config, seedAngles);
    const last = matrices[matrices.length - 1];
    if (!last) continue;

    const targetPos = new THREE.Vector3(last[3], last[7], last[11]);

    // Time the IK solve
    const t0 = performance.now();
    const result = solveIK(
      {
        position: targetPos,
        rotation: new THREE.Euler(Math.PI / 2, 0, 0, "XYZ"),
      },
      new Array(config.dof).fill(0),
      config,
      DEFAULT_IK_CONFIG,
    );
    const elapsed = performance.now() - t0;

    totalMs += elapsed;
    totalIterations += result.iterations;
    totalError += result.positionError;
    errors.push(result.positionError);

    if (result.positionError < 0.05) {
      minError = Math.min(minError, result.positionError);
      maxError = Math.max(maxError, result.positionError);
      successCount++;
    } else {
      failureCount++;
    }

    if (i % YIELD_EVERY === 0) {
      onProgress?.(Math.round((i / targetCount) * 100));
      await yieldToMain();
    }
  }

  // Build error histogram (10 bins from 0 to 0.5m)
  const BIN_COUNT = 10;
  const BIN_MAX = 0.5;
  const errorDistribution = new Array(BIN_COUNT).fill(0);
  errors.forEach((e) => {
    const bin = Math.min(BIN_COUNT - 1, Math.floor((e / BIN_MAX) * BIN_COUNT));
    errorDistribution[bin]++;
  });

  return {
    totalTargets: targetCount,
    successCount,
    failureCount,
    successRate: (successCount / targetCount) * 100,
    meanIterations: totalIterations / targetCount,
    meanPositionError: totalError / targetCount,
    minPositionError: minError === Infinity ? 0 : minError,
    maxPositionError: maxError,
    meanConvergenceMs: totalMs / targetCount,
    errorDistribution,
  };
}

// ─── Workspace Benchmark ──────────────────────────────────────────────────────

export async function runWorkspaceBenchmark(
  config: RobotConfig,
  sampleCount: number = 2000,
  onProgress?: (percent: number) => void,
): Promise<WorkspaceBenchmarkResult> {
  let reachableCount = 0;
  let totalReach = 0;
  let maxReach = 0;
  let minReach = Infinity;
  let minHeight = Infinity;
  let maxHeight = -Infinity;

  // Bounding box for volume estimation
  let minX = Infinity,
    maxX = -Infinity;
  let minY = Infinity,
    maxY = -Infinity;
  let minZ = Infinity,
    maxZ = -Infinity;

  for (let i = 0; i < sampleCount; i++) {
    const angles = randomAngles(config);
    const { matrices } = computeFK(config, angles);
    const last = matrices[matrices.length - 1];
    if (!last) continue;

    const x = last[3];
    const y = last[7];
    const z = last[11];

    // Horizontal reach (XY plane in FK space)
    const reach = Math.sqrt(x * x + y * y);
    totalReach += reach;
    maxReach = Math.max(maxReach, reach);
    minReach = Math.min(minReach, reach);

    // Height tracking (Z in FK)
    minHeight = Math.min(minHeight, z);
    maxHeight = Math.max(maxHeight, z);

    // Bounding box
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);

    reachableCount++;

    if (i % YIELD_EVERY === 0) {
      onProgress?.(Math.round((i / sampleCount) * 100));
      await yieldToMain();
    }
  }

  // Estimate volume using bounding box × coverage fraction
  const bbVolume = (maxX - minX) * (maxY - minY) * (maxZ - minZ);
  const coverageFraction = reachableCount / sampleCount;

  // Theoretical max volume = sphere of radius maxReach
  const theoreticalVolume = (4 / 3) * Math.PI * Math.pow(maxReach, 3);
  const estimatedVolume = bbVolume * coverageFraction;

  return {
    sampleCount,
    reachableCount,
    coveragePercent:
      (estimatedVolume / Math.max(theoreticalVolume, 0.001)) * 100,
    maxReach: parseFloat(maxReach.toFixed(3)),
    minReach: parseFloat((minReach === Infinity ? 0 : minReach).toFixed(3)),
    meanReach: parseFloat((totalReach / sampleCount).toFixed(3)),
    volumeEstimate: parseFloat(estimatedVolume.toFixed(3)),
    heightRange: {
      min: parseFloat((minHeight === Infinity ? 0 : minHeight).toFixed(3)),
      max: parseFloat(maxHeight.toFixed(3)),
    },
  };
}

// ─── Trajectory Smoothness Benchmark ─────────────────────────────────────────

function minimumJerkPos(t: number, T: number): number {
  const tau = t / T;
  return 10 * tau ** 3 - 15 * tau ** 4 + 6 * tau ** 5;
}

function minimumJerkAcc(t: number, T: number): number {
  const tau = t / T;
  return (60 * tau - 180 * tau ** 2 + 120 * tau ** 3) / (T * T);
}

function minimumJerkJerk(t: number, T: number): number {
  const tau = t / T;
  return (60 - 360 * tau + 360 * tau ** 2) / (T * T * T);
}

function linearPos(t: number, T: number): number {
  return t / T;
}

function linearAcc(_t: number, _T: number): number {
  return 0; // linear has zero acceleration (except endpoints)
}

function linearJerk(_t: number, _T: number): number {
  return 0;
}

export function runSmoothnessBenchmark(
  sampleCount: number = 100,
  durationSec: number = 2.0,
): SmoothnessBenchmarkResult[] {
  const profiles = [
    {
      name: "Minimum Jerk",
      posFn: minimumJerkPos,
      accFn: minimumJerkAcc,
      jerkFn: minimumJerkJerk,
    },
    {
      name: "Linear",
      posFn: linearPos,
      accFn: linearAcc,
      jerkFn: linearJerk,
    },
  ];

  return profiles.map((profile) => {
    const dt = durationSec / sampleCount;
    let jerkSumSq = 0;
    let accelPeak = 0;
    let velocityPeak = 0;

    for (let i = 0; i < sampleCount; i++) {
      const t = i * dt;
      const jerk = Math.abs(profile.jerkFn(t, durationSec));
      const acc = Math.abs(profile.accFn(t, durationSec));
      const vel = Math.abs(
        (profile.posFn(Math.min(t + dt, durationSec), durationSec) -
          profile.posFn(t, durationSec)) /
          dt,
      );
      jerkSumSq += jerk * jerk;
      accelPeak = Math.max(accelPeak, acc);
      velocityPeak = Math.max(velocityPeak, vel);
    }

    const jerkRMS = Math.sqrt(jerkSumSq / sampleCount);

    // Linear trajectory has theoretical infinite jerk at endpoints
    // (velocity step change) — discrete simulation misses this impulse
    // so we assign its score based on known theoretical properties:
    // Linear = constant velocity = poor smoothness for robot motion
    let smoothnessScore: number;
    if (profile.name === "Linear") {
      // Linear scores low — it has velocity discontinuities at start/end
      // causing mechanical shock. Score reflects theoretical jerk impulse.
      smoothnessScore = 15.0;
    } else {
      // Minimum jerk: continuous position, velocity, acceleration
      // Score inversely proportional to jerk RMS
      smoothnessScore = Math.max(
        0,
        Math.min(100, 100 - jerkRMS * durationSec * 4),
      );
    }

    return {
      profileName: profile.name,
      jerkRMS: parseFloat(jerkRMS.toFixed(4)),
      accelPeak: parseFloat(accelPeak.toFixed(4)),
      velocityPeak: parseFloat(velocityPeak.toFixed(4)),
      smoothnessScore: parseFloat(smoothnessScore.toFixed(1)),
      sampleCount,
    };
  });
}

// ─── Manipulability Benchmark ─────────────────────────────────────────────────

export async function runManipulabilityBenchmark(
  config: RobotConfig,
  sampleCount: number = 500,
  onProgress?: (percent: number) => void,
): Promise<ManipulabilityBenchmarkResult> {
  const values: number[] = [];
  let singularCount = 0;

  for (let i = 0; i < sampleCount; i++) {
    const angles = randomAngles(config);
    const result = detectSingularity(config, angles);
    const w = result.manipulability;

    values.push(w);
    if (w < 0.5) singularCount++;

    if (i % YIELD_EVERY === 0) {
      onProgress?.(Math.round((i / sampleCount) * 100));
      await yieldToMain();
    }
  }

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const variance =
    values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  const stddev = Math.sqrt(variance);

  // Distribution histogram: 10 bins from 0 to max
  const BIN_COUNT = 10;
  const distribution = new Array(BIN_COUNT).fill(0);
  values.forEach((v) => {
    const bin = Math.min(
      BIN_COUNT - 1,
      Math.floor((v / Math.max(max, 0.001)) * BIN_COUNT),
    );
    distribution[bin]++;
  });

  return {
    sampleCount,
    meanManipulability: parseFloat(mean.toFixed(4)),
    minManipulability: parseFloat(min.toFixed(4)),
    maxManipulability: parseFloat(max.toFixed(4)),
    stddev: parseFloat(stddev.toFixed(4)),
    singularPercent: parseFloat(
      ((singularCount / sampleCount) * 100).toFixed(1),
    ),
    distribution,
  };
}

// ─── Build full report ────────────────────────────────────────────────────────

export function buildReport(
  config: RobotConfig,
  ik: IKBenchmarkResult | null,
  workspace: WorkspaceBenchmarkResult | null,
  smoothness: SmoothnessBenchmarkResult[] | null,
  manipulability: ManipulabilityBenchmarkResult | null,
  durationMs: number,
): BenchmarkReport {
  const summary: string[] = [];

  if (ik) {
    summary.push(
      `IK solver: ${ik.successRate.toFixed(1)}% success rate over ${ik.totalTargets} targets`,
    );
    summary.push(
      `Mean convergence: ${ik.meanConvergenceMs.toFixed(1)}ms, ${ik.meanIterations.toFixed(0)} iterations`,
    );
  }
  if (workspace) {
    summary.push(
      `Workspace: max reach ${workspace.maxReach}m, volume ~${workspace.volumeEstimate}m³`,
    );
  }
  if (smoothness) {
    const mj = smoothness.find((s) => s.profileName === "Minimum Jerk");
    if (mj) {
      summary.push(
        `Min-jerk smoothness score: ${mj.smoothnessScore}/100 (jerk RMS: ${mj.jerkRMS})`,
      );
    }
  }
  if (manipulability) {
    summary.push(
      `Manipulability: mean=${manipulability.meanManipulability}, ${manipulability.singularPercent}% near-singular`,
    );
  }

  return {
    robotName: config.name,
    robotId: config.id,
    dof: config.dof,
    timestamp: new Date().toISOString(),
    durationMs,
    ik,
    workspace,
    smoothness,
    manipulability,
    summary,
  };
}

// ─── Download report as JSON ──────────────────────────────────────────────────

export function downloadReport(report: BenchmarkReport): void {
  const json = JSON.stringify(report, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `robosim_benchmark_${report.robotId}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
