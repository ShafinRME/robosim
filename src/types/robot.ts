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
