// Curriculum-grade tutorial syllabus for RoboSim's 10-tutorial track.
// Written to mirror a BSc Robotics/Mechatronics lab course structure —
// each tutorial maps to a standard topic in an intro robot kinematics
// course, with explicit learning objectives and lab relevance so this
// can double as real coursework, not just a product feature.
//
// Content here is METADATA only (syllabus-level). Full interactive lesson
// content + graded questions for each tutorial are built individually,
// one per day, starting Day 56.

export interface TutorialMeta {
  number: number; // 1-10, matches tutorial_progress.tutorial_number
  title: string;
  description: string;
  learningObjectives: string[];
  labRelevance: string; // how this maps to a typical robotics course/lab
  prerequisiteNumbers: number[]; // which tutorials must be completed first
  estimatedMinutes: number;
  icon: string;
}

export const TUTORIALS: TutorialMeta[] = [
  {
    number: 1,
    title: "Coordinate Frames & Rigid Body Transformations",
    description:
      "Establish the mathematical foundation every later tutorial builds on: how position and orientation are represented and composed.",
    learningObjectives: [
      "Represent a rigid body's pose using position vectors and rotation matrices",
      "Compose sequential transformations via homogeneous transformation matrices",
      "Distinguish between world frame, base frame, and end-effector frame",
    ],
    labRelevance:
      "Equivalent to Week 1-2 of a standard Robot Kinematics course — the prerequisite math (SO(3), SE(3), homogeneous coordinates) before DH parameters are introduced.",
    prerequisiteNumbers: [],
    estimatedMinutes: 20,
    icon: "🧭",
  },
  {
    number: 2,
    title: "Denavit-Hartenberg Parameters",
    description:
      "Learn the standard DH convention used to systematically describe any serial-link manipulator's geometry with 4 parameters per joint.",
    learningObjectives: [
      "Assign DH frames to a serial manipulator following the standard convention",
      "Extract a, α, d, θ parameters from a physical/virtual robot arm",
      "Build a DH parameter table for RoboSim's built-in robot configurations",
    ],
    labRelevance:
      "Directly corresponds to a robot kinematics lab exercise where students derive DH tables for a given manipulator — students use RoboSim's live DH editor to verify their derivation against a working model.",
    prerequisiteNumbers: [1],
    estimatedMinutes: 25,
    icon: "📐",
  },
  {
    number: 3,
    title: "Forward Kinematics",
    description:
      "Compute the end-effector's position and orientation from known joint angles by chaining DH transformation matrices.",
    learningObjectives: [
      "Derive the forward kinematics transformation chain from a DH table",
      "Compute end-effector pose for a given joint configuration by hand and verify against RoboSim",
      "Interpret intermediate transformation matrices at each joint",
    ],
    labRelevance:
      "Standard FK lab assignment — students typically compute this in MATLAB/Python; RoboSim lets them verify their hand/code-derived answer against a live 3D simulation instantly.",
    prerequisiteNumbers: [2],
    estimatedMinutes: 25,
    icon: "➡️",
  },
  {
    number: 4,
    title: "Inverse Kinematics",
    description:
      "Solve the inverse problem: given a target end-effector pose, find the joint angles that achieve it, using Jacobian-based iterative methods.",
    learningObjectives: [
      "Explain why closed-form IK solutions don't scale to arbitrary manipulators",
      "Understand the Jacobian's role in relating joint velocities to end-effector velocity",
      "Use RoboSim's IK solver and interpret convergence behavior, including failure cases",
    ],
    labRelevance:
      "Covers the IK unit found in most robotics courses (analytical vs. numerical methods) — RoboSim's damped least-squares solver with multi-start seeding gives students a working reference implementation to study.",
    prerequisiteNumbers: [3],
    estimatedMinutes: 30,
    icon: "🎯",
  },
  {
    number: 5,
    title: "Workspace Analysis",
    description:
      "Characterize the reachable and dexterous workspace of a manipulator, and understand how link lengths and joint limits shape it.",
    learningObjectives: [
      "Differentiate reachable workspace from dexterous workspace",
      "Use Monte Carlo sampling to approximate a manipulator's workspace boundary",
      "Evaluate how changing DH parameters affects workspace shape and volume",
    ],
    labRelevance:
      "Maps to workspace/reachability analysis labs — RoboSim's Monte Carlo workspace comparison tool lets students run this analysis interactively instead of scripting it from scratch.",
    prerequisiteNumbers: [3],
    estimatedMinutes: 20,
    icon: "🌐",
  },
  {
    number: 6,
    title: "Singularities & Manipulability",
    description:
      "Identify configurations where the robot loses degrees of freedom, and quantify dexterity using the manipulability index.",
    learningObjectives: [
      "Explain why the Jacobian becomes rank-deficient at a singularity",
      "Compute and interpret the manipulability index (Yoshikawa measure)",
      "Locate and visualize singular configurations for a given robot in RoboSim",
    ],
    labRelevance:
      "Core topic in advanced kinematics — singularity avoidance is critical for real robot controller design; students use RoboSim's live manipulability index display to build intuition before tackling the math independently.",
    prerequisiteNumbers: [4],
    estimatedMinutes: 25,
    icon: "⚠️",
  },
  {
    number: 7,
    title: "Trajectory Planning",
    description:
      "Generate smooth, continuous joint-space or task-space trajectories between waypoints using standard motion profiles.",
    learningObjectives: [
      "Compare linear, cubic, trapezoidal, and minimum-jerk motion profiles",
      "Explain why velocity/acceleration continuity matters for real actuators",
      "Design a multi-waypoint trajectory in RoboSim and evaluate smoothness",
    ],
    labRelevance:
      "Matches trajectory generation labs in motion planning courses — RoboSim's four built-in profiles let students compare profiles directly rather than only reading about them.",
    prerequisiteNumbers: [4],
    estimatedMinutes: 25,
    icon: "〰️",
  },
  {
    number: 8,
    title: "Robot Dynamics",
    description:
      "Move beyond kinematics into the forces and torques required to produce motion, including gravity compensation.",
    learningObjectives: [
      "Distinguish kinematics from dynamics in manipulator analysis",
      "Relate joint velocity/acceleration to actuator torque requirements",
      "Observe gravity torque effects on a live dynamics graph in RoboSim",
    ],
    labRelevance:
      "Introductory dynamics unit — a full dynamics course goes much further (Lagrangian/Newton-Euler formulations), but this tutorial builds the conceptual bridge using RoboSim's real-time torque visualization.",
    prerequisiteNumbers: [3],
    estimatedMinutes: 20,
    icon: "⚙️",
  },
  {
    number: 9,
    title: "Sensors & Feedback",
    description:
      "Understand how proximity, force-torque, and encoder sensors close the loop between planned and actual robot motion.",
    learningObjectives: [
      "Explain the role of proprioceptive vs. exteroceptive sensors in robotics",
      "Interpret simulated encoder, proximity, and force-torque sensor output",
      "Reason about how sensor noise/limits affect closed-loop control",
    ],
    labRelevance:
      "Complements sensor/perception labs — RoboSim's virtual sensor simulation lets students explore sensor behavior without needing physical hardware access.",
    prerequisiteNumbers: [3],
    estimatedMinutes: 15,
    icon: "📡",
  },
  {
    number: 10,
    title: "Capstone: Design Your Own Robot Arm",
    description:
      "Apply every prior concept to design a custom manipulator from scratch, then benchmark it against RoboSim's research benchmark suite.",
    learningObjectives: [
      "Define a full DH parameter set for an original robot design",
      "Justify design choices using workspace, manipulability, and IK performance metrics",
      "Interpret RoboSim's benchmark suite output (IK success rate, workspace coverage, smoothness, manipulability distribution) as design validation evidence",
    ],
    labRelevance:
      "Capstone/final project equivalent — synthesizes the full course. This is also the tutorial that feeds RoboSim's IEEE research data collection (robot_designs table), so student designs here carry real research value.",
    prerequisiteNumbers: [2, 4, 5, 6],
    estimatedMinutes: 45,
    icon: "🏆",
  },
];

export function getTutorialByNumber(n: number): TutorialMeta | undefined {
  return TUTORIALS.find((t) => t.number === n);
}
