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
    const { a, d, alpha, theta: thetaOffset } = config.joints[i].dhParams;
    const theta = (anglesInDegrees[i] * Math.PI) / 180 + thetaOffset;

    const Ti = dhMatrix(theta, d, a, alpha);
    T = multiply(T, Ti);
    matrices.push([...T]);
  }

  // Extract position from last column
  const x = T[3];
  const y = T[7];
  const z = T[11];

  // Extract Roll Pitch Yaw from rotation matrix
  // Using ZYX Euler convention
  const r11 = T[0],
    r21 = T[4],
    r31 = T[8];
  const r32 = T[9],
    r33 = T[10];
  const r12 = T[1],
    r13 = T[2];

  const pitch = Math.atan2(-r31, Math.sqrt(r32 * r32 + r33 * r33));
  const roll = Math.atan2(r32 / Math.cos(pitch), r33 / Math.cos(pitch));
  const yaw = Math.atan2(r21 / Math.cos(pitch), r11 / Math.cos(pitch));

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
