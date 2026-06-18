// ─── Types ────────────────────────────────────────────────────────────────────

export type ChallengeType =
  | "reach-target"
  | "trigger-singularity"
  | "avoid-collision-pass"
  | "joint-range-sweep"
  | "match-orientation";

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface ChallengeParams {
  // reach-target
  targetX?: number;
  targetY?: number;
  targetZ?: number;
  tolerance?: number;

  // trigger-singularity
  manipulabilityThreshold?: number;

  // joint-range-sweep
  requiredJointDeltaDeg?: number;

  // match-orientation
  targetPitch?: number;
  pitchTolerance?: number;
}

export interface Challenge {
  id: string;
  type: ChallengeType;
  title: string;
  description: string;
  difficulty: Difficulty;
  icon: string;
  requiresPanel?: string; // panel id to suggest opening
  generateParams: () => ChallengeParams;
  formatGoal: (params: ChallengeParams) => string; // human-readable target text
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function randomInRange(min: number, max: number): number {
  return parseFloat((min + Math.random() * (max - min)).toFixed(2));
}

// ─── Challenge 1 — Reach Target (Easy) ────────────────────────────────────────

const CHALLENGE_REACH_EASY: Challenge = {
  id: "reach-easy",
  type: "reach-target",
  title: "Reach the Target",
  description:
    "Use the IK panel to move the end-effector within range of a random target point.",
  difficulty: "Easy",
  icon: "🎯",
  requiresPanel: "ik",
  generateParams: () => ({
    targetX: randomInRange(1.0, 2.0),
    targetY: randomInRange(-1.0, 1.0),
    targetZ: randomInRange(0.5, 2.0),
    tolerance: 0.15,
  }),
  formatGoal: (p) =>
    `Get end-effector within ${p.tolerance}m of (${p.targetX}, ${p.targetY}, ${p.targetZ})`,
};

// ─── Challenge 2 — Reach Target (Hard, tighter tolerance) ─────────────────────

const CHALLENGE_REACH_HARD: Challenge = {
  id: "reach-hard",
  type: "reach-target",
  title: "Precision Reach",
  description:
    "Same as Reach the Target, but with a much tighter tolerance — fine-tune manually after solving IK.",
  difficulty: "Hard",
  icon: "🎯",
  requiresPanel: "ik",
  generateParams: () => ({
    targetX: randomInRange(1.0, 2.2),
    targetY: randomInRange(-1.2, 1.2),
    targetZ: randomInRange(0.4, 2.2),
    tolerance: 0.03,
  }),
  formatGoal: (p) =>
    `Get end-effector within ${p.tolerance}m of (${p.targetX}, ${p.targetY}, ${p.targetZ})`,
};

// ─── Challenge 3 — Trigger Singularity (Medium) ───────────────────────────────

const CHALLENGE_SINGULARITY: Challenge = {
  id: "trigger-singularity",
  type: "trigger-singularity",
  title: "Find a Singularity",
  description:
    "Manipulate the joints to drive the manipulability index below the threshold — find a wrist, elbow, or shoulder singularity.",
  difficulty: "Medium",
  icon: "⚠️",
  requiresPanel: "singularity",
  generateParams: () => ({
    manipulabilityThreshold: 0.5,
  }),
  formatGoal: (p) =>
    `Get manipulability index (w) below ${p.manipulabilityThreshold}`,
};

// ─── Challenge 4 — Joint Range Sweep (Easy) ───────────────────────────────────

const CHALLENGE_JOINT_SWEEP: Challenge = {
  id: "joint-sweep",
  type: "joint-range-sweep",
  title: "Full Joint Sweep",
  description:
    "Move every joint at least the required amount from its starting position — exercises understanding of the full joint control panel.",
  difficulty: "Easy",
  icon: "🦾",
  requiresPanel: "joint-controls",
  generateParams: () => ({
    requiredJointDeltaDeg: 30,
  }),
  formatGoal: (p) =>
    `Move every joint at least ${p.requiredJointDeltaDeg}° from its start position`,
};

// ─── Challenge 5 — Match Orientation (Hard) ───────────────────────────────────

const CHALLENGE_ORIENTATION: Challenge = {
  id: "match-orientation",
  type: "match-orientation",
  title: "Match the Pitch",
  description:
    "Adjust the robot's joints until the end-effector pitch matches the target angle — use the Euler/Quaternion panel to monitor live.",
  difficulty: "Hard",
  icon: "🧭",
  requiresPanel: "orientation",
  generateParams: () => ({
    targetPitch: randomInRange(-60, 60),
    pitchTolerance: 5,
  }),
  formatGoal: (p) =>
    `Get pitch within ${p.pitchTolerance}° of ${p.targetPitch}°`,
};

// ─── Challenge Registry ─────────────────────────────────────────────────────────

export const CHALLENGES: Challenge[] = [
  CHALLENGE_REACH_EASY,
  CHALLENGE_JOINT_SWEEP,
  CHALLENGE_SINGULARITY,
  CHALLENGE_ORIENTATION,
  CHALLENGE_REACH_HARD,
];

export function getChallengeById(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

// ─── Difficulty color mapping (for UI) ─────────────────────────────────────────

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  Easy: "#1D9E75",
  Medium: "#FBBF24",
  Hard: "#EF4444",
};
