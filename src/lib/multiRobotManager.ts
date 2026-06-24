import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { DHRobotArm, buildDHRobotArm } from "@/lib/dhGeometry";
import { computeFK } from "@/lib/forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RobotInstance {
  instanceId: string; // unique id e.g. "inst_1234"
  config: RobotConfig;
  angles: number[]; // frozen joint angles (degrees)
  position: THREE.Vector3; // world position offset
  color: string; // instance color (may differ from config)
  label: string; // display name e.g. "UR5 #2"
  arm: DHRobotArm | null; // Three.js arm object
  isActive: boolean; // currently selected for control
}

export interface MultiRobotScene {
  instances: Map<string, RobotInstance>;
  activeInstanceId: string | null;
}

// ─── Preset spawn positions ───────────────────────────────────────────────────
// Robots spawn at these offsets so they don't overlap

export const SPAWN_OFFSETS: THREE.Vector3[] = [
  new THREE.Vector3(0, 0, 0), // slot 0 — primary (always used)
  new THREE.Vector3(0, 0, 2.5), // slot 1 — behind
  new THREE.Vector3(2.5, 0, 0), // slot 2 — right
  new THREE.Vector3(-2.5, 0, 0), // slot 3 — left
  new THREE.Vector3(0, 0, -2.5), // slot 4 — front
];

// ─── Instance colors — distinct from robot config colors ──────────────────────

export const INSTANCE_COLORS = [
  "#7F77DD", // purple
  "#1D9E75", // green
  "#D85A30", // orange
  "#378ADD", // blue
  "#D4537E", // pink
];

// ─── Create a new robot instance ──────────────────────────────────────────────

export function createRobotInstance(
  config: RobotConfig,
  slotIndex: number,
  existingCount: number,
): RobotInstance {
  const instanceId = `inst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const position = SPAWN_OFFSETS[slotIndex % SPAWN_OFFSETS.length].clone();
  const color = INSTANCE_COLORS[existingCount % INSTANCE_COLORS.length];
  const label = `${config.name} #${existingCount + 1}`;

  return {
    instanceId,
    config,
    angles: new Array(config.dof).fill(0),
    position,
    color,
    label,
    arm: null,
    isActive: false,
  };
}

// ─── Build Three.js arm for an instance ──────────────────────────────────────

export function buildInstanceArm(
  instance: RobotInstance,
  scene: THREE.Scene,
): DHRobotArm {
  const arm = buildDHRobotArm(instance.config);
  arm.rootGroup.position.copy(instance.position);
  scene.add(arm.rootGroup);
  return arm;
}

// ─── Update a ghost arm to match frozen angles ────────────────────────────────

export function updateGhostArm(arm: DHRobotArm, angles: number[]): void {
  arm.updatePose(angles);
}

// ─── Remove instance arm from scene ──────────────────────────────────────────

export function removeInstanceArm(arm: DHRobotArm, scene: THREE.Scene): void {
  scene.remove(arm.rootGroup);
  arm.dispose?.();
}

// ─── Get end-effector world position for an instance ─────────────────────────

export function getInstanceEEPosition(instance: RobotInstance): THREE.Vector3 {
  const { matrices } = computeFK(instance.config, instance.angles);
  const last = matrices[matrices.length - 1];
  // FK(x,y,z) → Three.js(x,z,y) + position offset
  return new THREE.Vector3(
    last[3] + instance.position.x,
    last[11] + instance.position.y,
    last[7] + instance.position.z,
  );
}

// ─── Apply ghost tint to instance arm ────────────────────────────────────────
// Ghost arms are semi-transparent with instance color tint

export function applyGhostTint(
  arm: DHRobotArm,
  color: string,
  opacity: number = 0.45,
): void {
  arm.rootGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mat = obj.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.transparent = true;
        mat.opacity = opacity;
        mat.color.set(color);
        mat.emissive.set(color);
        mat.emissiveIntensity = 0.15;
        mat.needsUpdate = true;
      }
    }
  });
}

// ─── Apply active highlight to instance arm ───────────────────────────────────

export function applyActiveHighlight(arm: DHRobotArm, color: string): void {
  arm.rootGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mat = obj.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.emissive.set(color);
        mat.emissiveIntensity = 0.25;
        mat.needsUpdate = true;
      }
    }
  });
}

// ─── Instance label sprite ────────────────────────────────────────────────────
// Creates a canvas-based label that floats above the robot base

export function createInstanceLabel(
  label: string,
  color: string,
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  // Background pill
  ctx.fillStyle = "rgba(10,10,10,0.85)";
  ctx.beginPath();
  ctx.roundRect(4, 4, 248, 56, 12);
  ctx.fill();

  // Border
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(4, 4, 248, 56, 12);
  ctx.stroke();

  // Text
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 32);

  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.2, 0.3, 1);
  sprite.position.set(0, 0.4, 0);
  return sprite;
}
