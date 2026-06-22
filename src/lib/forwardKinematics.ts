/* eslint-disable @typescript-eslint/no-unused-vars */
import { RobotConfig, EndEffectorPose } from "@/types/robot";

// 4x4 matrix represented as flat array of 16 numbers
// row-major order: [r00,r01,r02,r03, r10,r11,r12,r13, ...]
type Mat4 = number[];

function identity(): Mat4 {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function multiply(A: Mat4, B: Mat4): Mat4 {
  const C: Mat4 = new Array(16).fill(0);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 4; k++) {
        C[i * 4 + j] += A[i * 4 + k] * B[k * 4 + j];
      }
    }
  }
  return C;
}

// ─── Raw-transform joint motion (URDF import support) ────────────────────────
// Rodrigues' rotation formula: rotate by angle θ about unit axis n̂
function axisRotationMatrix(
  axis: [number, number, number],
  angleRad: number,
): Mat4 {
  const [x, y, z] = axis;
  const len = Math.sqrt(x * x + y * y + z * z) || 1;
  const nx = x / len,
    ny = y / len,
    nz = z / len;

  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const t = 1 - c;

  return [
    t * nx * nx + c,
    t * nx * ny - s * nz,
    t * nx * nz + s * ny,
    0,
    t * nx * ny + s * nz,
    t * ny * ny + c,
    t * ny * nz - s * nx,
    0,
    t * nx * nz - s * ny,
    t * ny * nz + s * nx,
    t * nz * nz + c,
    0,
    0,
    0,
    0,
    1,
  ];
}

function axisTranslationMatrix(
  axis: [number, number, number],
  distance: number,
): Mat4 {
  const [x, y, z] = axis;
  const len = Math.sqrt(x * x + y * y + z * z) || 1;
  const nx = x / len,
    ny = y / len,
    nz = z / len;
  return [
    1,
    0,
    0,
    nx * distance,
    0,
    1,
    0,
    ny * distance,
    0,
    0,
    1,
    nz * distance,
    0,
    0,
    0,
    1,
  ];
}

function multiplyRaw(A: Mat4, B: Mat4): Mat4 {
  const C: Mat4 = new Array(16).fill(0);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 4; k++) {
        C[i * 4 + j] += A[i * 4 + k] * B[k * 4 + j];
      }
    }
  }
  return C;
}

// DH Transformation matrix for one joint
// T = Rz(theta) * Tz(d) * Tx(a) * Rx(alpha)
function dhMatrix(theta: number, d: number, a: number, alpha: number): Mat4 {
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);

  return [
    ct,
    -st * ca,
    st * sa,
    a * ct,
    st,
    ct * ca,
    -ct * sa,
    a * st,
    0,
    sa,
    ca,
    d,
    0,
    0,
    0,
    1,
  ];
}

export interface FKResult {
  pose: EndEffectorPose;
  matrices: Mat4[]; // T01, T02, T03, T04, T05, T06
}

export function computeFK(
  config: RobotConfig,
  anglesInDegrees: number[],
): FKResult {
  let T = identity();
  const matrices: Mat4[] = [];

  for (let i = 0; i < config.joints.length; i++) {
    const joint = config.joints[i];
    const isPrismatic = joint.jointType === "prismatic";

    let Ti: Mat4;

    if (joint.rawTransform && joint.rawAxis) {
      // ── URDF-imported joint: base transform × joint motion about local axis ──
      let motionMatrix: Mat4;
      if (isPrismatic) {
        // Prismatic: angle input is a linear distance along the axis
        motionMatrix = axisTranslationMatrix(joint.rawAxis, anglesInDegrees[i]);
      } else {
        // Revolute/continuous: angle input drives rotation about the axis
        const angleRad = (anglesInDegrees[i] * Math.PI) / 180;
        motionMatrix = axisRotationMatrix(joint.rawAxis, angleRad);
      }
      Ti = multiplyRaw(joint.rawTransform, motionMatrix);
    } else {
      // ── Hand-coded DH joint (UR5, SCARA, 3-DOF) — unchanged path ──────────
      const { a, d, alpha, theta: thetaOffset } = joint.dhParams;

      let theta: number;
      let dActual: number;

      if (isPrismatic) {
        theta = thetaOffset;
        dActual = d + (anglesInDegrees[i] * Math.PI) / 180;
      } else {
        theta = (anglesInDegrees[i] * Math.PI) / 180 + thetaOffset;
        dActual = d;
      }

      Ti = dhMatrix(theta, dActual, a, alpha);
    }

    T = multiply(T, Ti);
    matrices.push([...T]);
  }

  // Extract position from last column
  const x = T[3],
    y = T[7],
    z = T[11];

  // Row-major flat layout:
  // [0]r00 [1]r01 [2]r02 [3]tx
  // [4]r10 [5]r11 [6]r12 [7]ty
  // [8]r20 [9]r21 [10]r22 [11]tz
  const r00 = T[0],
    r10 = T[4],
    r20 = T[8];
  const r21 = T[9],
    r22 = T[10];
  const r01 = T[1],
    r11 = T[5];

  // ZYX Euler: pitch=atan2(-r20, sqrt(r00²+r10²))
  const pitch = Math.atan2(-r20, Math.sqrt(r00 * r00 + r10 * r10));
  const cosPitch = Math.cos(pitch);
  const roll =
    Math.abs(cosPitch) > 1e-6
      ? Math.atan2(r21 / cosPitch, r22 / cosPitch)
      : Math.atan2(-r22, r11); // gimbal lock fallback
  const yaw =
    Math.abs(cosPitch) > 1e-6 ? Math.atan2(r10 / cosPitch, r00 / cosPitch) : 0;

  const toDeg = (r: number) => (r * 180) / Math.PI;

  return {
    pose: {
      x: parseFloat(x.toFixed(4)),
      y: parseFloat(y.toFixed(4)),
      z: parseFloat(z.toFixed(4)),
      roll: parseFloat(toDeg(roll).toFixed(2)),
      pitch: parseFloat(toDeg(pitch).toFixed(2)),
      yaw: parseFloat(toDeg(yaw).toFixed(2)),
    },
    matrices,
  };
}
