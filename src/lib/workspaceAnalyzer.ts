import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface WorkspacePoint {
  x: number;
  y: number;
  z: number;
}

export interface WorkspaceStats {
  robotId: string;
  robotName: string;
  color: string;
  points: WorkspacePoint[];
  maxReach: number; // m — max distance from base
  minReach: number; // m — min distance from base
  volumeEst: number; // m³ — estimated reachable volume
  heightMin: number; // m — lowest point (Three.js Y)
  heightMax: number; // m — highest point (Three.js Y)
  sampleCount: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_SAMPLES = 3000;

// ─── Random joint angle within limits ────────────────────────────────────────

function randomAngle(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

// ─── FK position → Three.js space ────────────────────────────────────────────

// FK row-major: tx=m[3], ty=m[7], tz=m[11]
// Three.js: x=FK.x, y=FK.z, z=FK.y (matches dhGeometry.ts)

function fkToThree(mat: number[]): WorkspacePoint {
  return {
    x: mat[3],
    y: mat[11],
    z: mat[7],
  };
}

// ─── Main workspace analyzer ──────────────────────────────────────────────────

export function analyzeWorkspace(
  config: RobotConfig,
  samples: number = DEFAULT_SAMPLES,
): WorkspaceStats {
  const points: WorkspacePoint[] = [];

  let maxReach = 0;
  let minReach = Infinity;
  let heightMin = Infinity;
  let heightMax = -Infinity;

  // Bounding box for volume estimation
  let xMin = Infinity,
    xMax = -Infinity;
  let yMin = Infinity,
    yMax = -Infinity;
  let zMin = Infinity,
    zMax = -Infinity;

  for (let s = 0; s < samples; s++) {
    // Generate random joint angles within limits
    const anglesDeg = config.joints.map((joint) => {
      if (joint.jointType === "prismatic") {
        // Prismatic: sample within stroke
        return randomAngle(joint.min, joint.max);
      }
      return randomAngle(joint.min, joint.max);
    });

    try {
      const { matrices } = computeFK(config, anglesDeg);
      const lastMat = matrices[matrices.length - 1];
      if (!lastMat) continue;

      const pt = fkToThree(lastMat);
      points.push(pt);

      // Reach = horizontal distance from base (XZ plane in Three.js)
      const reach = Math.sqrt(pt.x ** 2 + pt.z ** 2);
      if (reach > maxReach) maxReach = reach;
      if (reach < minReach) minReach = reach;

      // Height
      if (pt.y < heightMin) heightMin = pt.y;
      if (pt.y > heightMax) heightMax = pt.y;

      // Bounding box
      if (pt.x < xMin) xMin = pt.x;
      if (pt.x > xMax) xMax = pt.x;
      if (pt.y < yMin) yMin = pt.y;
      if (pt.y > yMax) yMax = pt.y;
      if (pt.z < zMin) zMin = pt.z;
      if (pt.z > zMax) zMax = pt.z;
    } catch {
      // Skip failed FK computations
      continue;
    }
  }

  // Volume estimate — bounding box × fill factor (0.4 typical for robot workspace)
  const bbVolume = (xMax - xMin) * (yMax - yMin) * (zMax - zMin);
  const volumeEst = parseFloat((bbVolume * 0.4).toFixed(3));

  return {
    robotId: config.id,
    robotName: config.name,
    color: config.color,
    points,
    maxReach: parseFloat(maxReach.toFixed(3)),
    minReach: minReach === Infinity ? 0 : parseFloat(minReach.toFixed(3)),
    volumeEst: isNaN(volumeEst) ? 0 : volumeEst,
    heightMin: heightMin === Infinity ? 0 : parseFloat(heightMin.toFixed(3)),
    heightMax: heightMax === -Infinity ? 0 : parseFloat(heightMax.toFixed(3)),
    sampleCount: points.length,
  };
}

// ─── Multi-robot workspace analyzer ──────────────────────────────────────────

export function analyzeMultipleWorkspaces(
  configs: RobotConfig[],
  samplesPerRobot: number = DEFAULT_SAMPLES,
): WorkspaceStats[] {
  return configs.map((config) => analyzeWorkspace(config, samplesPerRobot));
}
