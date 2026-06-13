import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Quaternion {
  w: number;
  x: number;
  y: number;
  z: number;
}

export interface AxisAngle {
  axis: [number, number, number]; // unit vector
  angleDeg: number;
}

export interface OrientationData {
  // Euler angles (ZYX convention, degrees)
  roll: number;
  pitch: number;
  yaw: number;

  // Quaternion
  quaternion: Quaternion;

  // Rotation matrix (3×3, row-major)
  rotationMatrix: number[][];

  // Axis-angle
  axisAngle: AxisAngle;

  // Diagnostics
  isGimbalLock: boolean;
  quaternionNorm: number;
}

// ─── Extract rotation matrix from FK flat 4×4 ────────────────────────────────

// FK row-major flat 4×4:
// [r00 r01 r02 tx]  indices [0  1  2  3 ]
// [r10 r11 r12 ty]  indices [4  5  6  7 ]
// [r20 r21 r22 tz]  indices [8  9  10 11]

function extractRotationMatrix(m: number[]): number[][] {
  return [
    [m[0], m[1], m[2]],
    [m[4], m[5], m[6]],
    [m[8], m[9], m[10]],
  ];
}

// ─── Rotation matrix → Quaternion (Shepperd's method) ────────────────────────

function rotMatToQuaternion(R: number[][]): Quaternion {
  const trace = R[0][0] + R[1][1] + R[2][2];

  let w: number, x: number, y: number, z: number;

  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1.0);
    w = 0.25 / s;
    x = (R[2][1] - R[1][2]) * s;
    y = (R[0][2] - R[2][0]) * s;
    z = (R[1][0] - R[0][1]) * s;
  } else if (R[0][0] > R[1][1] && R[0][0] > R[2][2]) {
    const s = 2.0 * Math.sqrt(1.0 + R[0][0] - R[1][1] - R[2][2]);
    w = (R[2][1] - R[1][2]) / s;
    x = 0.25 * s;
    y = (R[0][1] + R[1][0]) / s;
    z = (R[0][2] + R[2][0]) / s;
  } else if (R[1][1] > R[2][2]) {
    const s = 2.0 * Math.sqrt(1.0 + R[1][1] - R[0][0] - R[2][2]);
    w = (R[0][2] - R[2][0]) / s;
    x = (R[0][1] + R[1][0]) / s;
    y = 0.25 * s;
    z = (R[1][2] + R[2][1]) / s;
  } else {
    const s = 2.0 * Math.sqrt(1.0 + R[2][2] - R[0][0] - R[1][1]);
    w = (R[1][0] - R[0][1]) / s;
    x = (R[0][2] + R[2][0]) / s;
    y = (R[1][2] + R[2][1]) / s;
    z = 0.25 * s;
  }

  // Normalize
  const norm = Math.sqrt(w * w + x * x + y * y + z * z);
  if (norm < 1e-10) return { w: 1, x: 0, y: 0, z: 0 };

  return {
    w: w / norm,
    x: x / norm,
    y: y / norm,
    z: z / norm,
  };
}

// ─── Quaternion → Axis-Angle ──────────────────────────────────────────────────

function quaternionToAxisAngle(q: Quaternion): AxisAngle {
  // Clamp w to [-1, 1] to avoid NaN in acos
  const w = Math.max(-1, Math.min(1, q.w));
  const angleDeg = (2 * Math.acos(Math.abs(w)) * 180) / Math.PI;

  const sinHalf = Math.sqrt(1 - w * w);

  if (sinHalf < 1e-6) {
    // Angle is near 0 — axis is arbitrary
    return { axis: [1, 0, 0], angleDeg: 0 };
  }

  const axis: [number, number, number] = [
    q.x / sinHalf,
    q.y / sinHalf,
    q.z / sinHalf,
  ];

  // Normalize axis
  const mag = Math.sqrt(axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2);
  if (mag > 1e-6) {
    axis[0] /= mag;
    axis[1] /= mag;
    axis[2] /= mag;
  }

  return { axis, angleDeg: parseFloat(angleDeg.toFixed(3)) };
}

// ─── Euler ZYX → from rotation matrix ────────────────────────────────────────

function extractEulerZYX(R: number[][]): {
  roll: number;
  pitch: number;
  yaw: number;
  isGimbalLock: boolean;
} {
  // ZYX convention:
  // pitch = atan2(-R[2][0], sqrt(R[0][0]² + R[1][0]²))
  const pitch = Math.atan2(-R[2][0], Math.sqrt(R[0][0] ** 2 + R[1][0] ** 2));

  const cosPitch = Math.cos(pitch);
  const isGimbalLock = Math.abs(cosPitch) < 0.02; // triggers at pitch > ~88.8°

  let roll: number, yaw: number;

  if (isGimbalLock) {
    // Gimbal lock — pitch ≈ ±90°
    yaw = 0;
    roll = Math.atan2(-R[1][2], R[1][1]);
  } else {
    roll = Math.atan2(R[2][1] / cosPitch, R[2][2] / cosPitch);
    yaw = Math.atan2(R[1][0] / cosPitch, R[0][0] / cosPitch);
  }

  const toDeg = (r: number) => parseFloat(((r * 180) / Math.PI).toFixed(3));

  return {
    roll: toDeg(roll),
    pitch: toDeg(pitch),
    yaw: toDeg(yaw),
    isGimbalLock,
  };
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function computeOrientation(
  config: RobotConfig,
  anglesDeg: number[],
): OrientationData {
  try {
    const { matrices } = computeFK(config, anglesDeg);
    const lastMat = matrices[matrices.length - 1];
    if (!lastMat) throw new Error("No FK matrix");

    const R = extractRotationMatrix(lastMat);
    const { roll, pitch, yaw, isGimbalLock } = extractEulerZYX(R);
    const quaternion = rotMatToQuaternion(R);
    const axisAngle = quaternionToAxisAngle(quaternion);

    const quaternionNorm = parseFloat(
      Math.sqrt(
        quaternion.w ** 2 +
          quaternion.x ** 2 +
          quaternion.y ** 2 +
          quaternion.z ** 2,
      ).toFixed(6),
    );

    // Format rotation matrix values
    const rotationMatrix = R.map((row) =>
      row.map((v) => parseFloat(v.toFixed(4))),
    );

    return {
      roll,
      pitch,
      yaw,
      quaternion,
      rotationMatrix,
      axisAngle,
      isGimbalLock,
      quaternionNorm,
    };
  } catch {
    return {
      roll: 0,
      pitch: 0,
      yaw: 0,
      quaternion: { w: 1, x: 0, y: 0, z: 0 },
      rotationMatrix: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      axisAngle: { axis: [1, 0, 0], angleDeg: 0 },
      isGimbalLock: false,
      quaternionNorm: 1,
    };
  }
}
