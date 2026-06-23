import { RobotConfig } from "@/types/robot";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SequenceStepId =
  | "idle"
  | "approach_pick"
  | "descend_pick"
  | "grip"
  | "lift_pick"
  | "approach_place"
  | "descend_place"
  | "release"
  | "lift_place"
  | "done";

export type ObjectState = "at_pick" | "held" | "at_place";

export interface PickPlaceTarget {
  x: number;
  y: number;
  z: number;
}

// Rotation to use during pick-place — keeps wrist stable
export const PICK_PLACE_ROTATION = { x: 90, y: 0, z: 0 };

export interface SequenceStep {
  id: SequenceStepId;
  label: string;
  description: string;
  target: PickPlaceTarget | null; // null = no IK move needed
  gripperOpen: boolean;
  holdDuration: number; // ms to wait after IK converges
}

export interface PickPlaceConfig {
  pickPos: PickPlaceTarget;
  placePos: PickPlaceTarget;
  approachHeight: number; // how high above pick/place to approach
  liftHeight: number; // how high to lift after gripping
}

export interface SequencerState {
  isRunning: boolean;
  currentStepId: SequenceStepId;
  currentStepIndex: number;
  totalSteps: number;
  objectState: ObjectState;
  completedSteps: SequenceStepId[];
  error: string | null;
}

// ─── Default config ───────────────────────────────────────────────────────────

export const DEFAULT_PICK_PLACE_CONFIG: PickPlaceConfig = {
  pickPos: { x: 1.5, y: -0.5, z: 0.5 },
  placePos: { x: 1.5, y: 0.8, z: 0.5 },
  approachHeight: 0.6,
  liftHeight: 0.8,
};

// ─── Build sequence steps from config ────────────────────────────────────────

export function buildSequence(cfg: PickPlaceConfig): SequenceStep[] {
  const { pickPos, placePos, approachHeight, liftHeight } = cfg;

  return [
    {
      id: "approach_pick",
      label: "Approach Pick",
      description: "Moving above pick position",
      target: { x: pickPos.x, y: pickPos.y, z: pickPos.z + approachHeight },
      gripperOpen: true,
      holdDuration: 600,
    },
    {
      id: "descend_pick",
      label: "Descend to Pick",
      description: "Descending to grasp object",
      target: { ...pickPos },
      gripperOpen: true,
      holdDuration: 700,
    },
    {
      id: "grip",
      label: "Grip Object",
      description: "Closing gripper",
      target: null,
      gripperOpen: false,
      holdDuration: 900,
    },
    {
      id: "lift_pick",
      label: "Lift Object",
      description: "Lifting object clear",
      target: { x: pickPos.x, y: pickPos.y, z: pickPos.z + liftHeight },
      gripperOpen: false,
      holdDuration: 600,
    },
    {
      id: "approach_place",
      label: "Approach Place",
      description: "Moving above place position",
      target: { x: placePos.x, y: placePos.y, z: placePos.z + approachHeight },
      gripperOpen: false,
      holdDuration: 600,
    },
    {
      id: "descend_place",
      label: "Descend to Place",
      description: "Descending to place position",
      target: { ...placePos },
      gripperOpen: false,
      holdDuration: 700,
    },
    {
      id: "release",
      label: "Release Object",
      description: "Opening gripper",
      target: null,
      gripperOpen: true,
      holdDuration: 900,
    },
    {
      id: "lift_place",
      label: "Lift Clear",
      description: "Retreating from place position",
      target: { x: placePos.x, y: placePos.y, z: placePos.z + liftHeight },
      gripperOpen: true,
      holdDuration: 600,
    },
  ];
}

// ─── Initial state ────────────────────────────────────────────────────────────

export function makeInitialState(): SequencerState {
  return {
    isRunning: false,
    currentStepId: "idle",
    currentStepIndex: -1,
    totalSteps: 8,
    objectState: "at_pick",
    completedSteps: [],
    error: null,
  };
}
