import { RobotConfig } from "@/types/robot";

const DEG = Math.PI / 180;

export const UR5: RobotConfig = {
  id: "ur5",
  name: "UR5",
  dof: 6,
  color: "#7F77DD",
  joints: [
    {
      name: "Base Rotation",
      min: -180,
      max: 180,
      dhParams: {
        a: 0,
        d: 0.0892 * 3,
        alpha: Math.PI / 2,
        theta: 0,
      },
    },
    {
      name: "Shoulder",
      min: -180,
      max: 180,
      dhParams: {
        a: 0.425 * 3,
        d: 0,
        alpha: 0,
        theta: 0,
      },
    },
    {
      name: "Elbow",
      min: -180,
      max: 180,
      dhParams: {
        a: 0.3922 * 3,
        d: 0,
        alpha: 0,
        theta: 0,
      },
    },
    {
      name: "Wrist 1",
      min: -180,
      max: 180,
      dhParams: {
        a: 0,
        d: 0.1093 * 3,
        alpha: Math.PI / 2,
        theta: 0,
      },
    },
    {
      name: "Wrist 2",
      min: -180,
      max: 180,
      dhParams: {
        a: 0,
        d: 0.0947 * 3,
        alpha: -Math.PI / 2,
        theta: 0,
      },
    },
    {
      name: "Wrist 3 (Tool)",
      min: -180,
      max: 180,
      dhParams: {
        a: 0,
        d: 0.0823 * 3,
        alpha: 0,
        theta: 0,
      },
    },
  ],
};

export const PLANAR_3DOF: RobotConfig = {
  id: "planar3dof",
  name: "3-DOF Planar",
  dof: 3,
  color: "#1D9E75",
  joints: [
    {
      name: "Joint 1",
      min: -180,
      max: 180,
      dhParams: { a: 0.5 * 3, d: 0, alpha: 0, theta: 0 },
    },
    {
      name: "Joint 2",
      min: -180,
      max: 180,
      dhParams: { a: 0.4 * 3, d: 0, alpha: 0, theta: 0 },
    },
    {
      name: "Joint 3",
      min: -180,
      max: 180,
      dhParams: { a: 0.3 * 3, d: 0, alpha: 0, theta: 0 },
    },
  ],
};

export const SCARA: RobotConfig = {
  id: "scara",
  name: "SCARA",
  dof: 4,
  color: "#D85A30",
  joints: [
    {
      name: "Joint 1",
      min: -180,
      max: 180,
      dhParams: { a: 0.325 * 3, d: 0, alpha: 0, theta: 0 },
    },
    {
      name: "Joint 2",
      min: -180,
      max: 180,
      dhParams: { a: 0.275 * 3, d: 0, alpha: Math.PI, theta: 0 },
    },
    {
      name: "Z Linear",
      min: -0.2,
      max: 0.2,
      dhParams: { a: 0, d: 0.2 * 3, alpha: 0, theta: 0 },
    },
    {
      name: "Tool Rotation",
      min: -180,
      max: 180,
      dhParams: { a: 0, d: 0.05 * 3, alpha: 0, theta: 0 },
    },
  ],
};

export const ROBOTS: Record<string, RobotConfig> = {
  ur5: UR5,
  planar3dof: PLANAR_3DOF,
  scara: SCARA,
};

export const DEFAULT_ROBOT = "ur5";
