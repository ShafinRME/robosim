import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface JointDynamics {
  velocity: number; // deg/s
  acceleration: number; // deg/s²
  torque: number; // N·m (gravity compensation estimate)
  velocityRatio: number; // 0.0 → 1.0 (fraction of limit)
  accelRatio: number; // 0.0 → 1.0 (fraction of limit)
  torqueRatio: number; // 0.0 → 1.0 (fraction of limit)
  velocityOk: boolean;
  accelOk: boolean;
  torqueOk: boolean;
}

export interface DynamicsResult {
  joints: JointDynamics[];
  worstVelocityJoint: number; // index
  worstTorqueJoint: number; // index
  hasVelocityViolation: boolean;
  hasTorqueViolation: boolean;
  totalPower: number; // watts (estimated)
}

// ─── UR5 Hardware Limits ──────────────────────────────────────────────────────

// Real UR5 joint speed limits (deg/s)
const VELOCITY_LIMITS = [180, 180, 180, 180, 180, 180];

// Real UR5 joint acceleration limits (deg/s²)
const ACCEL_LIMITS = [800, 800, 800, 800, 800, 800];

// Real UR5 joint torque limits (N·m)
const TORQUE_LIMITS = [150, 150, 150, 54, 54, 54];

// ─── Link Mass Estimates ──────────────────────────────────────────────────────

// Approximate masses for UR5 links (kg), base to tool
// Real UR5: total ~18.4kg
const LINK_MASSES = [3.7, 8.393, 2.275, 1.219, 1.219, 0.1879];

// Gravity constant
const G = 9.81; // m/s²

// ─── Velocity & Acceleration Calculator ──────────────────────────────────────

export interface AngleSnapshot {
  angles: number[]; // degrees
  timestamp: number; // ms
}

export function computeVelocities(
  current: AngleSnapshot,
  previous: AngleSnapshot,
): number[] {
  const dt = (current.timestamp - previous.timestamp) / 1000; // s
  if (dt <= 0) return current.angles.map(() => 0);

  return current.angles.map((angle, i) => {
    const prev = previous.angles[i] ?? angle;
    return Math.abs((angle - prev) / dt); // deg/s
  });
}

export function computeAccelerations(
  currentVel: number[],
  previousVel: number[],
  dt: number, // seconds
): number[] {
  if (dt <= 0) return currentVel.map(() => 0);
  return currentVel.map((v, i) => {
    const prev = previousVel[i] ?? v;
    return Math.abs((v - prev) / dt); // deg/s²
  });
}

// ─── Gravity Torque Estimator ─────────────────────────────────────────────────

// For each joint i, torque = Σ(mass_j × g × horizontal_distance_j)
// where j goes from i+1 to n (all downstream links)
// horizontal distance = distance from joint i axis to link j CoM
// projected onto the plane perpendicular to gravity (XZ plane in Three.js)

export function computeGravityTorques(
  config: RobotConfig,
  anglesDeg: number[],
): number[] {
  const n = config.joints.length;
  const { matrices } = computeFK(config, anglesDeg);

  // Extract joint positions in FK space
  // FK: tx=m[3], ty=m[7], tz=m[11]
  // Gravity acts in FK -Y direction (down)
  const jointPositions: [number, number, number][] = [];

  // Base origin
  jointPositions.push([0, 0, 0]);

  for (const mat of matrices) {
    jointPositions.push([mat[3], mat[7], mat[11]]);
  }

  const torques: number[] = [];

  for (let i = 0; i < n; i++) {
    let torque = 0;
    const jointPos = jointPositions[i];

    // Sum contribution of all downstream links
    for (let j = i + 1; j <= n; j++) {
      const linkStart = jointPositions[j - 1];
      const linkEnd = jointPositions[j];

      // Center of mass = midpoint of link
      const comX = (linkStart[0] + linkEnd[0]) / 2;
      const comY = (linkStart[1] + linkEnd[1]) / 2;

      // Horizontal distance from joint i to CoM
      // In FK space: X is horizontal, Y is vertical (gravity direction)
      const dx = comX - jointPos[0];
      const dy = comY - jointPos[1]; // not used for horizontal distance

      // Horizontal lever arm (perpendicular to gravity)
      const leverArm = Math.abs(dx);

      // Mass of link j
      const mass = LINK_MASSES[j - 1] ?? 1.0;

      torque += mass * G * leverArm;

      // suppress unused warning
      void dy;
    }

    torques.push(torque);
  }

  return torques;
}

// ─── Main Calculator ──────────────────────────────────────────────────────────

export function computeDynamics(
  config: RobotConfig,
  anglesDeg: number[],
  velocities: number[],
  accelerations: number[],
): DynamicsResult {
  const n = config.joints.length;
  const torques = computeGravityTorques(config, anglesDeg);

  // Use config limits if available, else fall back to UR5 defaults
  const velLimits = VELOCITY_LIMITS.slice(0, n);
  const accLimits = ACCEL_LIMITS.slice(0, n);
  const torqueLimits = TORQUE_LIMITS.slice(0, n);

  const joints: JointDynamics[] = [];
  let worstVelocityJoint = 0;
  let worstTorqueJoint = 0;
  let worstVelRatio = 0;
  let worstTorqueRatio = 0;
  let totalPower = 0;

  for (let i = 0; i < n; i++) {
    const vel = velocities[i] ?? 0;
    const acc = accelerations[i] ?? 0;
    const torque = torques[i] ?? 0;

    const velLimit = velLimits[i] ?? 180;
    const accLimit = accLimits[i] ?? 800;
    const torqueLimit = torqueLimits[i] ?? 54;

    const velocityRatio = vel / velLimit;
    const accelRatio = acc / accLimit;
    const torqueRatio = torque / torqueLimit;

    const velocityOk = velocityRatio <= 1.0;
    const accelOk = accelRatio <= 1.0;
    const torqueOk = torqueRatio <= 1.0;

    // Power = torque × angular_velocity (convert deg/s → rad/s)
    const velRad = (vel * Math.PI) / 180;
    totalPower += torque * velRad;

    if (velocityRatio > worstVelRatio) {
      worstVelRatio = velocityRatio;
      worstVelocityJoint = i;
    }
    if (torqueRatio > worstTorqueRatio) {
      worstTorqueRatio = torqueRatio;
      worstTorqueJoint = i;
    }

    joints.push({
      velocity: parseFloat(vel.toFixed(2)),
      acceleration: parseFloat(acc.toFixed(2)),
      torque: parseFloat(torque.toFixed(2)),
      velocityRatio: parseFloat(velocityRatio.toFixed(3)),
      accelRatio: parseFloat(accelRatio.toFixed(3)),
      torqueRatio: parseFloat(torqueRatio.toFixed(3)),
      velocityOk,
      accelOk,
      torqueOk,
    });
  }

  return {
    joints,
    worstVelocityJoint,
    worstTorqueJoint,
    hasVelocityViolation: joints.some((j) => !j.velocityOk),
    hasTorqueViolation: joints.some((j) => !j.torqueOk),
    totalPower: parseFloat(totalPower.toFixed(2)),
  };
}
