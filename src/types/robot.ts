export interface DHParams {
  a: number;
  d: number;
  alpha: number;
  theta: number;
}

export type JointType = "revolute" | "prismatic";

export interface JointConfig {
  name: string;
  min: number;
  max: number;
  jointType?: JointType; // default = revolute
  dhParams: DHParams;
  // ── URDF import support ──────────────────────────────────────────────────
  // When present, FK uses this raw 4×4 transform + axis instead of DH params.
  // Populated only for joints imported via urdfParser.ts — hand-coded robots
  // (UR5, SCARA, 3-DOF) never set these and are unaffected.
  rawTransform?: number[]; // row-major flat 4×4, base transform before joint motion
  rawAxis?: [number, number, number]; // local rotation/translation axis
}

export interface RobotConfig {
  id: string;
  name: string;
  dof: number;
  joints: JointConfig[];
  color: string;
}

export interface JointAngles {
  values: number[];
}

export interface EndEffectorPose {
  x: number;
  y: number;
  z: number;
  roll: number;
  pitch: number;
  yaw: number;
}
