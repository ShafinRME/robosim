import * as THREE from "three";

// ─── Types ────────────────────────────────────────────────────────────────────

export type CollisionType = "none" | "ground" | "self" | "workspace_limit";

export interface CollisionResult {
  hasCollision: boolean;
  type: CollisionType;
  message: string;
  severity: "none" | "warning" | "critical";
}

export interface CollisionConfig {
  groundY: number; // Y level of ground plane in Three.js space
  workspaceRadius: number; // max reach radius
  linkRadius: number; // approximate radius of each link for self-collision
  minLinkDistance: number; // min distance between non-adjacent links
}

export const DEFAULT_COLLISION_CONFIG: CollisionConfig = {
  groundY: -0.3, // slightly above grid
  workspaceRadius: 4.0, // max reach in Three.js units
  linkRadius: 0.06, // link cylinder radius
  minLinkDistance: 0.15, // min distance between non-adjacent links
};

// ─── Helper: distance from point to line segment ──────────────────────────────

function pointToSegmentDistance(
  point: THREE.Vector3,
  segA: THREE.Vector3,
  segB: THREE.Vector3,
): number {
  const ab = new THREE.Vector3().subVectors(segB, segA);
  const ap = new THREE.Vector3().subVectors(point, segA);
  const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.dot(ab)));
  const closest = new THREE.Vector3().copy(segA).addScaledVector(ab, t);
  return point.distanceTo(closest);
}

// ─── Helper: distance between two line segments ───────────────────────────────

function segmentToSegmentDistance(
  a1: THREE.Vector3,
  a2: THREE.Vector3,
  b1: THREE.Vector3,
  b2: THREE.Vector3,
): number {
  // Sample multiple points along each segment and find min distance
  // Simple approximation — accurate enough for collision detection
  const SAMPLES = 8;
  let minDist = Infinity;

  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES;
    const pointA = new THREE.Vector3().lerpVectors(a1, a2, t);
    const dist = pointToSegmentDistance(pointA, b1, b2);
    if (dist < minDist) minDist = dist;
  }

  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES;
    const pointB = new THREE.Vector3().lerpVectors(b1, b2, t);
    const dist = pointToSegmentDistance(pointB, a1, a2);
    if (dist < minDist) minDist = dist;
  }

  return minDist;
}

// ─── Extract joint positions from FK matrices ─────────────────────────────────
// FK matrices are row-major: tx=m[3], ty=m[7], tz=m[11]
// Three.js: x=FK.x, y=FK.z, z=-FK.y

function fkMatrixToThreePos(m: number[]): THREE.Vector3 {
  return new THREE.Vector3(m[3], m[11], -m[7]);
}

// ─── Main collision detector ──────────────────────────────────────────────────

export function detectCollisions(
  fkMatrices: number[][], // intermediate FK matrices from computeFK
  cfg: CollisionConfig = DEFAULT_COLLISION_CONFIG,
): CollisionResult {
  // Build joint positions in Three.js space
  const origin = new THREE.Vector3(0, 0, 0);
  const joints: THREE.Vector3[] = [origin];

  for (const mat of fkMatrices) {
    joints.push(fkMatrixToThreePos(mat));
  }

  const endEffector = joints[joints.length - 1];

  // ── Check 1: Ground collision ─────────────────────────────────────────────
  for (let i = 1; i < joints.length; i++) {
    // Check joint position
    if (joints[i].y < cfg.groundY) {
      return {
        hasCollision: true,
        type: "ground",
        message: `Link ${i} below ground plane`,
        severity: "critical",
      };
    }
    // Check multiple points along each link (not just midpoint)
    for (let t = 0; t <= 1; t += 0.25) {
      const pt = new THREE.Vector3().lerpVectors(joints[i - 1], joints[i], t);
      if (pt.y < cfg.groundY) {
        return {
          hasCollision: true,
          type: "ground",
          message: `Link ${i} below ground plane`,
          severity: "critical",
        };
      }
    }
  }

  // ── Check 2: Workspace limit ──────────────────────────────────────────────
  const eeRadius = Math.sqrt(endEffector.x ** 2 + endEffector.z ** 2);
  if (eeRadius > cfg.workspaceRadius) {
    return {
      hasCollision: true,
      type: "workspace_limit",
      message: `End effector outside workspace (${eeRadius.toFixed(2)}m > ${cfg.workspaceRadius}m)`,
      severity: "warning",
    };
  }

  // ── Check 3: Self collision ───────────────────────────────────────────────
  // Check every pair of non-adjacent links
  const n = joints.length - 1; // number of links

  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      // Skip adjacent links (they share a joint)
      const dist = segmentToSegmentDistance(
        joints[i],
        joints[i + 1],
        joints[j],
        joints[j + 1],
      );

      if (dist < cfg.minLinkDistance) {
        return {
          hasCollision: true,
          type: "self",
          message: `Link ${i + 1} and Link ${j + 1} too close (${dist.toFixed(3)}m)`,
          severity: "critical",
        };
      }
    }
  }

  // ── No collision ──────────────────────────────────────────────────────────
  return {
    hasCollision: false,
    type: "none",
    message: "Clear",
    severity: "none",
  };
}
