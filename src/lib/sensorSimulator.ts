import { RobotConfig } from "@/types/robot";
import { EndEffectorPose } from "@/types/robot";
import { DynamicsResult } from "@/lib/dynamicsCalculator";
import { computeFK } from "@/lib/forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ProximitySensorConfig {
  range: number; // detection range in meters
  targets: Array<{ x: number; y: number; z: number; label: string }>;
}

export interface ProximitySensorReading {
  isDetecting: boolean;
  nearestTarget: string | null;
  nearestDistance: number;
  distanceToTargets: Array<{ label: string; distance: number }>;
  signalStrength: number; // 0.0 (far) → 1.0 (contact)
}

export interface ForceTorqueSensorReading {
  fx: number;
  fy: number;
  fz: number; // force components (N)
  tx: number;
  ty: number;
  tz: number; // torque components (N·m)
  magnitude: number; // total force magnitude (N)
  torqueMagnitude: number; // total torque magnitude (N·m)
  isOverload: boolean; // exceeds max rated load
  maxLoad: number; // rated max force (N)
}

export interface EncoderReading {
  jointIndex: number;
  jointName: string;
  rawCounts: number;
  maxCounts: number;
  reconstructedAngleDeg: number;
  truAngleDeg: number;
  errorDeg: number;
  resolution: number; // bits
}

export interface SensorReadings {
  proximity: ProximitySensorReading;
  forceTorque: ForceTorqueSensorReading;
  encoders: EncoderReading[];
  timestamp: number;
}

// ─── Default sensor configs ───────────────────────────────────────────────────

export const DEFAULT_PROXIMITY_CONFIG: ProximitySensorConfig = {
  range: 0.5,
  targets: [
    { x: 1.5, y: -0.5, z: 0.5, label: "Pick" },
    { x: 1.5, y: 0.8, z: 0.5, label: "Place" },
    { x: 0.0, y: 0.0, z: 0.0, label: "Home" },
  ],
};

// ─── Proximity Sensor ─────────────────────────────────────────────────────────

export function computeProximitySensor(
  config: RobotConfig,
  anglesDeg: number[],
  sensorConfig: ProximitySensorConfig,
): ProximitySensorReading {
  const { matrices } = computeFK(config, anglesDeg);
  const last = matrices[matrices.length - 1];
  if (!last) {
    return {
      isDetecting: false,
      nearestTarget: null,
      nearestDistance: Infinity,
      distanceToTargets: [],
      signalStrength: 0,
    };
  }

  // End-effector position in FK space
  const eeX = last[3];
  const eeY = last[7];
  const eeZ = last[11];

  const distanceToTargets = sensorConfig.targets.map((target) => {
    const dx = eeX - target.x;
    const dy = eeY - target.y;
    const dz = eeZ - target.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return { label: target.label, distance };
  });

  // Sort by distance
  distanceToTargets.sort((a, b) => a.distance - b.distance);

  const nearest = distanceToTargets[0];
  const isDetecting = nearest ? nearest.distance <= sensorConfig.range : false;

  const signalStrength = nearest
    ? Math.max(0, 1 - nearest.distance / sensorConfig.range)
    : 0;

  return {
    isDetecting,
    nearestTarget: nearest?.label ?? null,
    nearestDistance: nearest?.distance ?? Infinity,
    distanceToTargets,
    signalStrength: Math.min(1, signalStrength),
  };
}

// ─── Force/Torque Sensor ──────────────────────────────────────────────────────

// Estimates end-effector F/T from joint torques using simplified Jacobian transpose
// τ = Jᵀ · F  →  F ≈ (Jᵀ)⁺ · τ
// We use a simplified version: distribute joint torques across Cartesian axes

export function computeForceTorqueSensor(
  config: RobotConfig,
  anglesDeg: number[],
  dynamicsResult: DynamicsResult,
  maxLoad: number = 150,
): ForceTorqueSensorReading {
  const torques = dynamicsResult.joints.map((j) => j.torque);
  const n = torques.length;

  if (n === 0) {
    return {
      fx: 0,
      fy: 0,
      fz: 0,
      tx: 0,
      ty: 0,
      tz: 0,
      magnitude: 0,
      torqueMagnitude: 0,
      isOverload: false,
      maxLoad,
    };
  }

  const { matrices } = computeFK(config, anglesDeg);

  // Build simplified force estimate from last 3 joint torques
  // (wrist joints most directly affect end-effector forces)
  const wristTorques = torques.slice(-Math.min(3, n));

  // Extract end-effector orientation axes from last FK matrix
  const last = matrices[matrices.length - 1] ?? [
    1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
  ];

  // X axis of end-effector frame (col 0 of rotation)
  const ex = [last[0], last[4], last[8]];
  // Y axis of end-effector frame (col 1)
  const ey = [last[1], last[5], last[9]];
  // Z axis of end-effector frame (col 2)
  const ez = [last[2], last[6], last[10]];

  // Project wrist torques onto EE axes
  const t0 = wristTorques[0] ?? 0;
  const t1 = wristTorques[1] ?? 0;
  const t2 = wristTorques[2] ?? 0;

  // Scale factor: torque → force (simplified, assumes ~0.1m moment arm)
  const MOMENT_ARM = 0.1;

  const fx = (t0 * ex[0] + t1 * ey[0] + t2 * ez[0]) / MOMENT_ARM;
  const fy = (t0 * ex[1] + t1 * ey[1] + t2 * ez[1]) / MOMENT_ARM;
  const fz = (t0 * ex[2] + t1 * ey[2] + t2 * ez[2]) / MOMENT_ARM;

  // Torque components — from first 3 joints (base/shoulder/elbow)
  const baseTorques = torques.slice(0, Math.min(3, n));
  const tx = baseTorques[0] ?? 0;
  const ty = baseTorques[1] ?? 0;
  const tz = baseTorques[2] ?? 0;

  const magnitude = Math.sqrt(fx * fx + fy * fy + fz * fz);
  const torqueMagnitude = Math.sqrt(tx * tx + ty * ty + tz * tz);

  return {
    fx: parseFloat(fx.toFixed(3)),
    fy: parseFloat(fy.toFixed(3)),
    fz: parseFloat(fz.toFixed(3)),
    tx: parseFloat(tx.toFixed(3)),
    ty: parseFloat(ty.toFixed(3)),
    tz: parseFloat(tz.toFixed(3)),
    magnitude: parseFloat(magnitude.toFixed(3)),
    torqueMagnitude: parseFloat(torqueMagnitude.toFixed(3)),
    isOverload: magnitude > maxLoad,
    maxLoad,
  };
}

// ─── Joint Encoder Simulator ──────────────────────────────────────────────────

// Simulates quadrature encoder with configurable resolution + Gaussian noise

function gaussianNoise(stddev: number): number {
  // Box-Muller transform
  const u1 = Math.random();
  const u2 = Math.random();
  return stddev * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function computeEncoderReadings(
  config: RobotConfig,
  anglesDeg: number[],
  resolutionBits: number = 12,
  noiseStddevDeg: number = 0.02,
): EncoderReading[] {
  const countsPerRev = Math.pow(2, resolutionBits); // e.g. 4096 for 12-bit

  return config.joints.map((joint, i) => {
    const trueAngle = anglesDeg[i] ?? 0;

    // Add Gaussian noise to simulate real encoder
    const noisyAngle = trueAngle + gaussianNoise(noiseStddevDeg);

    // Normalize angle to [min, max] range
    const range = joint.max - joint.min;
    const normalizedAngle = (noisyAngle - joint.min) / range; // 0 → 1
    const clamped = Math.max(0, Math.min(1, normalizedAngle));

    // Quantize to encoder counts
    const rawCounts = Math.round(clamped * (countsPerRev - 1));

    // Reconstruct angle from counts
    const reconstructedAngle =
      joint.min + (rawCounts / (countsPerRev - 1)) * range;

    // Error between true and reconstructed
    const errorDeg = reconstructedAngle - trueAngle;

    return {
      jointIndex: i,
      jointName: joint.name,
      rawCounts,
      maxCounts: countsPerRev - 1,
      reconstructedAngleDeg: parseFloat(reconstructedAngle.toFixed(4)),
      truAngleDeg: parseFloat(trueAngle.toFixed(4)),
      errorDeg: parseFloat(errorDeg.toFixed(4)),
      resolution: resolutionBits,
    };
  });
}

// ─── Aggregate all sensor readings ────────────────────────────────────────────

export function computeAllSensors(
  config: RobotConfig,
  anglesDeg: number[],
  dynamicsResult: DynamicsResult,
  proximityConfig: ProximitySensorConfig,
  encoderBits: number,
  encoderNoise: number,
): SensorReadings {
  return {
    proximity: computeProximitySensor(config, anglesDeg, proximityConfig),
    forceTorque: computeForceTorqueSensor(config, anglesDeg, dynamicsResult),
    encoders: computeEncoderReadings(
      config,
      anglesDeg,
      encoderBits,
      encoderNoise,
    ),
    timestamp: Date.now(),
  };
}
