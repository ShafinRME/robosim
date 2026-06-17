// ─── Types ────────────────────────────────────────────────────────────────────

export interface SymbolExplanation {
  symbol: string; // LaTeX symbol, e.g. "J_i"
  meaning: string; // plain English
}

export interface FormulaBlock {
  label: string; // short title for this specific formula
  latex: string; // LaTeX source (no $ delimiters needed)
  displayMode?: boolean; // true = centered block, false = inline
  symbols: SymbolExplanation[];
}

export interface TheoryTopic {
  id: string;
  title: string;
  icon: string;
  summary: string; // one-line description
  relatedPanel?: string; // panel id this topic relates to (for contextual link)
  formulas: FormulaBlock[];
}

// ─── Topic 1 — Forward Kinematics ─────────────────────────────────────────────

const TOPIC_FK: TheoryTopic = {
  id: "fk",
  title: "Forward Kinematics",
  icon: "🦾",
  summary: "Computing end-effector pose from joint angles using DH parameters",
  relatedPanel: "endeffector",
  formulas: [
    {
      label: "DH Transformation Matrix",
      latex:
        "T_i = \\begin{bmatrix} \\cos\\theta_i & -\\sin\\theta_i\\cos\\alpha_i & \\sin\\theta_i\\sin\\alpha_i & a_i\\cos\\theta_i \\\\ \\sin\\theta_i & \\cos\\theta_i\\cos\\alpha_i & -\\cos\\theta_i\\sin\\alpha_i & a_i\\sin\\theta_i \\\\ 0 & \\sin\\alpha_i & \\cos\\alpha_i & d_i \\\\ 0 & 0 & 0 & 1 \\end{bmatrix}",
      displayMode: true,
      symbols: [
        {
          symbol: "\\theta_i",
          meaning: "joint angle of joint i (variable for revolute)",
        },
        {
          symbol: "d_i",
          meaning: "joint offset along z-axis (variable for prismatic)",
        },
        { symbol: "a_i", meaning: "link length along x-axis" },
        { symbol: "\\alpha_i", meaning: "link twist angle about x-axis" },
      ],
    },
    {
      label: "Cumulative Transform",
      latex: "T_{0\\to n} = T_1 \\cdot T_2 \\cdot T_3 \\cdots T_n",
      displayMode: true,
      symbols: [
        {
          symbol: "T_{0\\to n}",
          meaning: "transform from base frame to end-effector frame",
        },
        { symbol: "T_i", meaning: "transform from frame i-1 to frame i" },
      ],
    },
  ],
};

// ─── Topic 2 — Jacobian ────────────────────────────────────────────────────────

const TOPIC_JACOBIAN: TheoryTopic = {
  id: "jacobian",
  title: "Jacobian Matrix",
  icon: "🔢",
  summary: "Mapping joint velocities to end-effector velocity",
  relatedPanel: "jacobian",
  formulas: [
    {
      label: "Velocity Mapping",
      latex: "\\dot{x} = J(q)\\,\\dot{q}",
      displayMode: true,
      symbols: [
        { symbol: "\\dot{x}", meaning: "end-effector linear velocity (3×1)" },
        { symbol: "J(q)", meaning: "Jacobian matrix at current joint angles" },
        { symbol: "\\dot{q}", meaning: "joint velocity vector (n×1)" },
      ],
    },
    {
      label: "Revolute Joint Column",
      latex: "J_i = z_{i-1} \\times (p_e - p_{i-1})",
      displayMode: true,
      symbols: [
        { symbol: "z_{i-1}", meaning: "z-axis (rotation axis) of frame i-1" },
        { symbol: "p_e", meaning: "end-effector position" },
        { symbol: "p_{i-1}", meaning: "origin of frame i-1" },
      ],
    },
    {
      label: "Manipulability Index",
      latex: "w = \\sqrt{\\det(J J^T)}",
      displayMode: true,
      symbols: [
        {
          symbol: "w",
          meaning: "manipulability — distance from singularity (0 = singular)",
        },
        {
          symbol: "J J^T",
          meaning: "3×3 symmetric matrix used for singularity analysis",
        },
      ],
    },
    {
      label: "Condition Number",
      latex: "\\kappa = \\dfrac{\\sigma_{max}}{\\sigma_{min}}",
      displayMode: true,
      symbols: [
        {
          symbol: "\\sigma_{max}, \\sigma_{min}",
          meaning: "largest/smallest singular values of J",
        },
        {
          symbol: "\\kappa",
          meaning: "condition number — κ=1 is ideal, κ→∞ is singular",
        },
      ],
    },
  ],
};

// ─── Topic 3 — Inverse Kinematics ──────────────────────────────────────────────

const TOPIC_IK: TheoryTopic = {
  id: "ik",
  title: "Inverse Kinematics",
  icon: "🎯",
  summary:
    "Solving joint angles for a target end-effector pose using Damped Least Squares",
  relatedPanel: "ik",
  formulas: [
    {
      label: "Damped Least Squares Update",
      latex: "\\Delta\\theta = J^T (J J^T + \\lambda^2 I)^{-1} \\, \\Delta e",
      displayMode: true,
      symbols: [
        { symbol: "\\Delta\\theta", meaning: "joint angle update step" },
        {
          symbol: "\\Delta e",
          meaning: "position error (target − current end-effector)",
        },
        {
          symbol: "\\lambda",
          meaning:
            "damping factor (0.05 in RoboSim) — stabilizes near singularities",
        },
        { symbol: "I", meaning: "3×3 identity matrix" },
      ],
    },
    {
      label: "Iterative Update Rule",
      latex: "\\theta_{k+1} = \\theta_k + \\alpha\\,\\Delta\\theta",
      displayMode: true,
      symbols: [
        { symbol: "\\theta_k", meaning: "joint angles at iteration k" },
        {
          symbol: "\\alpha",
          meaning: "step size scaling factor (0.4 in RoboSim)",
        },
      ],
    },
  ],
};

// ─── Topic 4 — Orientation ──────────────────────────────────────────────────────

const TOPIC_ORIENTATION: TheoryTopic = {
  id: "orientation",
  title: "Orientation Representations",
  icon: "🧭",
  summary: "Converting between rotation matrix, Euler angles, and quaternions",
  relatedPanel: "orientation",
  formulas: [
    {
      label: "Quaternion from Rotation Matrix (trace > 0 case)",
      latex: "w = \\dfrac{\\sqrt{1+r_{11}+r_{22}+r_{33}}}{2}",
      displayMode: true,
      symbols: [
        {
          symbol: "r_{11}, r_{22}, r_{33}",
          meaning: "diagonal elements of rotation matrix R",
        },
        { symbol: "w", meaning: "scalar (real) component of quaternion" },
      ],
    },
    {
      label: "ZYX Euler Pitch Extraction",
      latex:
        "\\beta = \\text{atan2}\\big(-r_{31},\\ \\sqrt{r_{11}^2+r_{21}^2}\\big)",
      displayMode: true,
      symbols: [
        { symbol: "\\beta", meaning: "pitch angle" },
        {
          symbol: "r_{31}, r_{11}, r_{21}",
          meaning: "rotation matrix elements",
        },
      ],
    },
    {
      label: "Gimbal Lock Condition",
      latex:
        "\\cos\\beta \\approx 0 \\quad \\Leftrightarrow \\quad \\beta \\approx \\pm 90°",
      displayMode: true,
      symbols: [
        {
          symbol: "\\beta",
          meaning: "pitch — when near ±90°, roll and yaw become coupled",
        },
      ],
    },
  ],
};

// ─── Topic 5 — Trajectory Planning ──────────────────────────────────────────────

const TOPIC_TRAJECTORY: TheoryTopic = {
  id: "trajectory",
  title: "Trajectory Planning",
  icon: "🛤",
  summary: "Smooth motion profiles between waypoints",
  relatedPanel: "waypoints",
  formulas: [
    {
      label: "Minimum Jerk Position Profile",
      latex: "s(\\tau) = 10\\tau^3 - 15\\tau^4 + 6\\tau^5, \\quad \\tau = t/T",
      displayMode: true,
      symbols: [
        {
          symbol: "s(\\tau)",
          meaning: "normalized position, 0 → 1 over the segment",
        },
        { symbol: "\\tau", meaning: "normalized time (0 to 1)" },
        { symbol: "T", meaning: "total segment duration" },
      ],
    },
    {
      label: "Velocity Profile",
      latex: "\\dot{s}(\\tau) = \\dfrac{30\\tau^2 - 60\\tau^3 + 30\\tau^4}{T}",
      displayMode: true,
      symbols: [
        {
          symbol: "\\dot{s}(\\tau)",
          meaning: "velocity — derivative of position profile",
        },
      ],
    },
  ],
};

// ─── Topic 6 — Dynamics ──────────────────────────────────────────────────────────

const TOPIC_DYNAMICS: TheoryTopic = {
  id: "dynamics",
  title: "Joint Dynamics",
  icon: "⚡",
  summary: "Estimating gravity torque required at each joint",
  relatedPanel: "dynamics",
  formulas: [
    {
      label: "Gravity Torque (simplified Newton-Euler)",
      latex: "\\tau_i = \\sum_{j=i+1}^{n} m_j \\, g \\, d_j",
      displayMode: true,
      symbols: [
        { symbol: "\\tau_i", meaning: "torque required at joint i" },
        { symbol: "m_j", meaning: "mass of link j" },
        { symbol: "g", meaning: "gravitational acceleration, 9.81 m/s²" },
        {
          symbol: "d_j",
          meaning:
            "horizontal lever arm from joint i to link j's center of mass",
        },
      ],
    },
  ],
};

// ─── Theory Registry ─────────────────────────────────────────────────────────────

export const THEORY_TOPICS: TheoryTopic[] = [
  TOPIC_FK,
  TOPIC_JACOBIAN,
  TOPIC_IK,
  TOPIC_ORIENTATION,
  TOPIC_TRAJECTORY,
  TOPIC_DYNAMICS,
];

export function getTopicById(id: string): TheoryTopic | undefined {
  return THEORY_TOPICS.find((t) => t.id === id);
}

export function getTopicByPanel(panelId: string): TheoryTopic | undefined {
  return THEORY_TOPICS.find((t) => t.relatedPanel === panelId);
}
