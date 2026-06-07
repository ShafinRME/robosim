// ─── Types ────────────────────────────────────────────────────────────────────

export interface CycleTimeResult {
  lastCycleMs: number;
  minCycleMs: number;
  avgCycleMs: number;
  maxCycleMs: number;
  cycleCount: number;
}

export interface JointUtilizationResult {
  utilizationPct: number[]; // 0→100% per joint
  minSeen: number[]; // min angle seen per joint
  maxSeen: number[]; // max angle seen per joint
}

export interface SmoothnessResult {
  jerkPerJoint: number[]; // deg/s³ per joint
  smoothnessScore: number; // 0→100 (100 = perfectly smooth)
  rating: "Excellent" | "Good" | "Fair" | "Poor";
}

export interface PerformanceResult {
  cycleTime: CycleTimeResult;
  utilization: JointUtilizationResult;
  smoothness: SmoothnessResult;
  sessionDurationMs: number;
  totalAnglesTraveled: number[]; // cumulative degrees moved per joint
}

// ─── Cycle Time Tracker ───────────────────────────────────────────────────────

export class CycleTimeTracker {
  private timestamps: number[] = [];
  private cycleTimes: number[] = [];
  private startTime: number = performance.now();

  recordCycle(): void {
    const now = performance.now();
    this.timestamps.push(now);

    if (this.timestamps.length >= 2) {
      const last = this.timestamps[this.timestamps.length - 2];
      const cycleMs = now - last;
      this.cycleTimes.push(cycleMs);

      // Keep only last 50 cycles
      if (this.cycleTimes.length > 50) this.cycleTimes.shift();
    }
  }

  getResult(): CycleTimeResult {
    if (this.cycleTimes.length === 0) {
      return {
        lastCycleMs: 0,
        minCycleMs: 0,
        avgCycleMs: 0,
        maxCycleMs: 0,
        cycleCount: 0,
      };
    }

    const min = Math.min(...this.cycleTimes);
    const max = Math.max(...this.cycleTimes);
    const avg =
      this.cycleTimes.reduce((a, b) => a + b, 0) / this.cycleTimes.length;
    const last = this.cycleTimes[this.cycleTimes.length - 1];

    return {
      lastCycleMs: parseFloat(last.toFixed(1)),
      minCycleMs: parseFloat(min.toFixed(1)),
      avgCycleMs: parseFloat(avg.toFixed(1)),
      maxCycleMs: parseFloat(max.toFixed(1)),
      cycleCount: this.timestamps.length,
    };
  }

  reset(): void {
    this.timestamps = [];
    this.cycleTimes = [];
    this.startTime = performance.now();
  }

  getSessionDurationMs(): number {
    return performance.now() - this.startTime;
  }
}

// ─── Joint Utilization Tracker ────────────────────────────────────────────────

export class JointUtilizationTracker {
  private minSeen: number[];
  private maxSeen: number[];
  private jointLimits: { min: number; max: number }[];

  constructor(jointLimits: { min: number; max: number }[]) {
    this.jointLimits = jointLimits;
    this.minSeen = jointLimits.map((j) => j.max); // start at max so first record sets it
    this.maxSeen = jointLimits.map((j) => j.min); // start at min so first record sets it
  }

  record(anglesDeg: number[]): void {
    anglesDeg.forEach((angle, i) => {
      if (angle < this.minSeen[i]) this.minSeen[i] = angle;
      if (angle > this.maxSeen[i]) this.maxSeen[i] = angle;
    });
  }

  getResult(): JointUtilizationResult {
    const utilizationPct = this.jointLimits.map((limit, i) => {
      const totalRange = limit.max - limit.min;
      if (totalRange === 0) return 0;
      const usedRange = this.maxSeen[i] - this.minSeen[i];
      return parseFloat(
        Math.min(100, (usedRange / totalRange) * 100).toFixed(1),
      );
    });

    return {
      utilizationPct,
      minSeen: this.minSeen.map((v) => parseFloat(v.toFixed(1))),
      maxSeen: this.maxSeen.map((v) => parseFloat(v.toFixed(1))),
    };
  }

  reset(jointLimits: { min: number; max: number }[]): void {
    this.jointLimits = jointLimits;
    this.minSeen = jointLimits.map((j) => j.max);
    this.maxSeen = jointLimits.map((j) => j.min);
  }
}

// ─── Smoothness Tracker ───────────────────────────────────────────────────────

export class SmoothnessTracker {
  private velocityHistory: number[][] = []; // last 3 velocity snapshots
  private lastTimestamp: number = 0;
  private jerkHistory: number[][] = []; // rolling jerk per joint

  record(velocities: number[], timestamp: number): void {
    this.velocityHistory.push([...velocities]);
    if (this.velocityHistory.length > 3) this.velocityHistory.shift();

    if (this.velocityHistory.length === 3 && this.lastTimestamp > 0) {
      const dt = (timestamp - this.lastTimestamp) / 1000;
      if (dt > 0) {
        const n = velocities.length;
        const jerk: number[] = [];

        for (let i = 0; i < n; i++) {
          // Jerk = Δacceleration / Δt
          // acceleration[t] ≈ (vel[t] - vel[t-1]) / dt
          const acc1 =
            (this.velocityHistory[1][i] - this.velocityHistory[0][i]) / dt;
          const acc2 =
            (this.velocityHistory[2][i] - this.velocityHistory[1][i]) / dt;
          const j = Math.abs((acc2 - acc1) / dt);
          jerk.push(j);
        }

        this.jerkHistory.push(jerk);
        if (this.jerkHistory.length > 20) this.jerkHistory.shift();
      }
    }

    this.lastTimestamp = timestamp;
  }

  getResult(n: number): SmoothnessResult {
    if (this.jerkHistory.length === 0) {
      return {
        jerkPerJoint: new Array(n).fill(0),
        smoothnessScore: 100,
        rating: "Excellent",
      };
    }

    // Average jerk per joint over history
    const jerkPerJoint = Array.from({ length: n }, (_, i) => {
      const vals = this.jerkHistory.map((h) => h[i] ?? 0);
      return parseFloat(
        (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2),
      );
    });

    // Smoothness score: 100 = zero jerk, 0 = very jerky
    // Max expected jerk for UR5: ~5000 deg/s³
    const maxJerk = Math.max(...jerkPerJoint, 1);
    const normalizedJerk = Math.min(1, maxJerk / 5000);
    const smoothnessScore = parseFloat(((1 - normalizedJerk) * 100).toFixed(1));

    const rating =
      smoothnessScore >= 85
        ? "Excellent"
        : smoothnessScore >= 65
          ? "Good"
          : smoothnessScore >= 40
            ? "Fair"
            : "Poor";

    return { jerkPerJoint, smoothnessScore, rating };
  }

  reset(): void {
    this.velocityHistory = [];
    this.jerkHistory = [];
    this.lastTimestamp = 0;
  }
}

// ─── Total angles traveled ────────────────────────────────────────────────────

export function computeTotalTravel(
  prevAngles: number[],
  currAngles: number[],
): number[] {
  return currAngles.map((curr, i) => Math.abs(curr - (prevAngles[i] ?? curr)));
}
