// ─── Types ────────────────────────────────────────────────────────────────────

export type ValidationType =
  | "manual"
  | "joint-change"
  | "panel-open"
  | "ik-solved";

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  targetSelector: string; // data-tutorial-id value to spotlight
  placement: "top" | "bottom" | "left" | "right" | "center";
  validation: ValidationType;
  validationParam?: string; // e.g. joint index "1", or panel id "ik"
}

export interface Tutorial {
  id: string;
  title: string;
  description: string;
  icon: string;
  steps: TutorialStep[];
}

// ─── Lesson 1 — Forward Kinematics Basics ────────────────────────────────────

const LESSON_FK: Tutorial = {
  id: "fk-basics",
  title: "Forward Kinematics Basics",
  description: "Learn how joint angles determine end-effector position",
  icon: "🦾",
  steps: [
    {
      id: "fk-intro",
      title: "Welcome to RoboSim",
      body: "Forward Kinematics (FK) computes the end-effector position from joint angles. Let's see this in action using the Joint Controls panel on the left.",
      targetSelector: "joint-controls",
      placement: "right",
      validation: "manual",
    },
    {
      id: "fk-move-joint",
      title: "Move Joint 2",
      body: "Drag the J2 (Shoulder) slider to a new angle. Watch how the robot arm moves in the 3D scene.",
      targetSelector: "joint-slider-1",
      placement: "right",
      validation: "joint-change",
      validationParam: "1",
    },
    {
      id: "fk-end-effector",
      title: "Reading the Result",
      body: "Open the End Effector panel (press F) to see the computed X, Y, Z position — this is the output of Forward Kinematics.",
      targetSelector: "sidebar-icon-endeffector",
      placement: "left",
      validation: "panel-open",
      validationParam: "endeffector",
    },
    {
      id: "fk-complete",
      title: "Lesson Complete!",
      body: "You've learned that FK maps joint angles → end-effector pose. Every slider movement re-runs this calculation in real time.",
      targetSelector: "center",
      placement: "center",
      validation: "manual",
    },
  ],
};

// ─── Lesson 2 — Inverse Kinematics ────────────────────────────────────────────

const LESSON_IK: Tutorial = {
  id: "ik-basics",
  title: "Inverse Kinematics",
  description: "Learn how to solve for joint angles given a target position",
  icon: "🎯",
  steps: [
    {
      id: "ik-intro",
      title: "What is Inverse Kinematics?",
      body: "IK is the reverse problem: given a target XYZ position, find the joint angles that reach it. Open the IK panel (press I) to try it.",
      targetSelector: "sidebar-icon-ik",
      placement: "left",
      validation: "panel-open",
      validationParam: "ik",
    },
    {
      id: "ik-set-target",
      title: "Set a Target",
      body: "Adjust the X, Y, Z sliders to choose a target position for the end-effector to reach.",
      targetSelector: "ik-target-position",
      placement: "left",
      validation: "manual",
    },
    {
      id: "ik-solve",
      title: "Solve It",
      body: "Click 'Solve IK' and watch the robot animate into a configuration that reaches your target.",
      targetSelector: "ik-solve-button",
      placement: "left",
      validation: "ik-solved",
    },
    {
      id: "ik-complete",
      title: "Lesson Complete!",
      body: "RoboSim uses a Jacobian Damped Least-Squares solver internally — it iteratively nudges joint angles to minimize position error.",
      targetSelector: "center",
      placement: "center",
      validation: "manual",
    },
  ],
};

// ─── Lesson 3 — Singularities ──────────────────────────────────────────────────

const LESSON_SINGULARITY: Tutorial = {
  id: "singularity-basics",
  title: "Understanding Singularities",
  description: "See what happens when a robot loses a degree of freedom",
  icon: "⚠️",
  steps: [
    {
      id: "sing-intro",
      title: "What is a Singularity?",
      body: "A singularity is a configuration where the robot loses the ability to move in certain directions. Open the Singularity panel (press S) to monitor this live.",
      targetSelector: "sidebar-icon-singularity",
      placement: "left",
      validation: "panel-open",
      validationParam: "singularity",
    },
    {
      id: "sing-trigger",
      title: "Trigger a Wrist Singularity",
      body: "Set Joint 5 (Wrist 2) close to 0°. Watch the Manipulability Index drop and the status change to WARNING.",
      targetSelector: "joint-slider-4",
      placement: "right",
      validation: "joint-change",
      validationParam: "4",
    },
    {
      id: "sing-complete",
      title: "Lesson Complete!",
      body: "Near singularities, small end-effector movements require huge joint velocities. Real robots slow down automatically to avoid damage here.",
      targetSelector: "center",
      placement: "center",
      validation: "manual",
    },
  ],
};

// ─── Tutorial Registry ─────────────────────────────────────────────────────────

export const TUTORIALS: Tutorial[] = [LESSON_FK, LESSON_IK, LESSON_SINGULARITY];

export function getTutorialById(id: string): Tutorial | undefined {
  return TUTORIALS.find((t) => t.id === id);
}
