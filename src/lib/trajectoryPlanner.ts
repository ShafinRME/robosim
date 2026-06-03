// ─── Types ────────────────────────────────────────────────────────────────────

export type TrajectoryType =
  | "minimum_jerk"
  | "trapezoidal"
  | "cubic"
  | "linear";

export interface TrajectoryPoint {
  time: number; // seconds from start
  position: number; // joint angle (degrees) or position (m)
  velocity: number; // deg/s or m/s
  acceleration: number; // deg/s² or m/s²
}

export interface JointTrajectory {
  jointIndex: number;
  points: TrajectoryPoint[];
  duration: number;
}

export interface MultiJointTrajectory {
  joints: JointTrajectory[];
  duration: number;
  type: TrajectoryType;
  waypointIndex: number;
}

// ─── Minimum Jerk Trajectory ──────────────────────────────────────────────────
//
// The minimum jerk trajectory minimizes the integral of jerk² (third derivative)
// This produces the smoothest possible motion — used in neuroscience models
// of human arm movement and in high-precision industrial robots.
//
// Formula: s(t) = 10τ³ - 15τ⁴ + 6τ⁵  where τ = t/T
// Velocity: ṡ(t) = (30τ² - 60τ³ + 30τ⁴) / T
// Acceleration: s̈(t) = (60τ - 180τ² + 120τ³) / T²

function minimumJerkProfile(
  t: number,
  T: number,
): { pos: number; vel: number; acc: number } {
  const tau = Math.min(t / T, 1);
  const pos = 10 * tau ** 3 - 15 * tau ** 4 + 6 * tau ** 5;
  const vel = (30 * tau ** 2 - 60 * tau ** 3 + 30 * tau ** 4) / T;
  const acc = (60 * tau - 180 * tau ** 2 + 120 * tau ** 3) / (T * T);
  return { pos, vel, acc };
}

// ─── Trapezoidal Velocity Profile ─────────────────────────────────────────────
//
// Accelerate → cruise → decelerate
// Most common in industrial robots (KUKA, ABB, Fanuc)
// accelFraction: fraction of time spent accelerating (default 0.2)

function trapezoidalProfile(
  t: number,
  T: number,
  accelFraction: number = 0.2,
): { pos: number; vel: number; acc: number } {
  const tau = Math.min(t / T, 1);
  const ta = accelFraction; // accel phase end
  const td = 1 - accelFraction; // decel phase start

  let pos: number;
  let vel: number;
  let acc: number;

  const vMax = 1 / (1 - accelFraction); // normalized max velocity

  if (tau < ta) {
    // Acceleration phase
    acc = vMax / ta;
    vel = acc * tau;
    pos = 0.5 * acc * tau * tau;
  } else if (tau < td) {
    // Cruise phase
    acc = 0;
    vel = vMax;
    pos = 0.5 * vMax * ta + vMax * (tau - ta);
  } else {
    // Deceleration phase
    const dt = tau - td;
    acc = -vMax / ta;
    vel = vMax + acc * dt;
    pos = 0.5 * vMax * ta + vMax * (td - ta) + vMax * dt + 0.5 * acc * dt * dt;
  }

  return { pos, vel: vel / T, acc: acc / (T * T) };
}

// ─── Cubic Polynomial ─────────────────────────────────────────────────────────
// Simple cubic: starts and ends at zero velocity

function cubicProfile(
  t: number,
  T: number,
): { pos: number; vel: number; acc: number } {
  const tau = Math.min(t / T, 1);
  const pos = 3 * tau ** 2 - 2 * tau ** 3;
  const vel = (6 * tau - 6 * tau ** 2) / T;
  const acc = (6 - 12 * tau) / (T * T);
  return { pos, vel, acc };
}

// ─── Linear ───────────────────────────────────────────────────────────────────

function linearProfile(
  t: number,
  T: number,
): { pos: number; vel: number; acc: number } {
  const tau = Math.min(t / T, 1);
  return { pos: tau, vel: 1 / T, acc: 0 };
}

// ─── Generate trajectory for one joint ───────────────────────────────────────

function generateJointTrajectory(
  jointIndex: number,
  startAngle: number,
  endAngle: number,
  duration: number,
  type: TrajectoryType,
  numSamples: number = 60,
): JointTrajectory {
  const delta = endAngle - startAngle;
  const points: TrajectoryPoint[] = [];

  for (let i = 0; i <= numSamples; i++) {
    const t = (i / numSamples) * duration;

    let profile: { pos: number; vel: number; acc: number };

    switch (type) {
      case "minimum_jerk":
        profile = minimumJerkProfile(t, duration);
        break;
      case "trapezoidal":
        profile = trapezoidalProfile(t, duration);
        break;
      case "cubic":
        profile = cubicProfile(t, duration);
        break;
      case "linear":
      default:
        profile = linearProfile(t, duration);
        break;
    }

    points.push({
      time: t,
      position: startAngle + delta * profile.pos,
      velocity: delta * profile.vel,
      acceleration: delta * profile.acc,
    });
  }

  return { jointIndex, points, duration };
}

// ─── Generate full multi-joint trajectory ─────────────────────────────────────

export function generateTrajectory(
  startAngles: number[],
  endAngles: number[],
  duration: number,
  type: TrajectoryType = "minimum_jerk",
  waypointIndex: number = 0,
): MultiJointTrajectory {
  const joints = startAngles.map((start, i) =>
    generateJointTrajectory(i, start, endAngles[i], duration, type),
  );

  return { joints, duration, type, waypointIndex };
}

// ─── Sample trajectory at time t ─────────────────────────────────────────────
// Returns joint angles at a given time

export function sampleTrajectory(
  traj: MultiJointTrajectory,
  t: number,
): number[] {
  return traj.joints.map((joint) => {
    // Binary search or linear scan for the right segment
    const points = joint.points;
    const tClamped = Math.min(t, joint.duration);

    // Find surrounding points
    let lo = 0;
    let hi = points.length - 1;

    while (lo < hi - 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (points[mid].time <= tClamped) lo = mid;
      else hi = mid;
    }

    // Interpolate between lo and hi
    const p0 = points[lo];
    const p1 = points[hi];

    if (p1.time === p0.time) return p0.position;

    const alpha = (tClamped - p0.time) / (p1.time - p0.time);
    return p0.position + alpha * (p1.position - p0.position);
  });
}

// ─── Get velocity profile for visualization ───────────────────────────────────

export function getVelocityProfile(
  traj: MultiJointTrajectory,
  jointIndex: number = 0,
): { t: number; v: number }[] {
  const joint = traj.joints[jointIndex];
  if (!joint) return [];
  return joint.points.map((p) => ({ t: p.time, v: p.velocity }));
}

// ─── Get max velocity across all joints ──────────────────────────────────────

export function getMaxVelocity(traj: MultiJointTrajectory): number {
  let max = 0;
  for (const joint of traj.joints) {
    for (const pt of joint.points) {
      if (Math.abs(pt.velocity) > max) max = Math.abs(pt.velocity);
    }
  }
  return max;
}
