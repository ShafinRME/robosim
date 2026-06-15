import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GhostArm {
  group: THREE.Group;
  updatePose: (anglesDeg: number[]) => void;
  dispose: () => void;
}

// ─── FK position → Three.js ───────────────────────────────────────────────────

function fkPosToThree(m: number[]): THREE.Vector3 {
  return new THREE.Vector3(m[3], m[11], m[7]);
}

// ─── Create one ghost arm ─────────────────────────────────────────────────────

export function createGhostArm(
  config: RobotConfig,
  opacity: number = 0.28,
): GhostArm {
  const group = new THREE.Group();

  // Parse color
  const color = new THREE.Color(config.color);

  // Joint spheres
  const jointGeo = new THREE.SphereGeometry(0.06, 10, 10);
  const jointMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
  });

  // Link cylinders
  const linkMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: opacity * 0.7,
    depthWrite: false,
    wireframe: false,
  });

  const jointMeshes: THREE.Mesh[] = [];
  const linkMeshes: THREE.Mesh[] = [];

  const n = config.joints.length;

  // Create joint spheres
  for (let i = 0; i < n; i++) {
    const mesh = new THREE.Mesh(jointGeo, jointMat.clone());
    group.add(mesh);
    jointMeshes.push(mesh);
  }

  // Create link cylinders
  for (let i = 0; i < n; i++) {
    const linkGeo = new THREE.CylinderGeometry(0.025, 0.03, 1, 8);
    const mesh = new THREE.Mesh(linkGeo, linkMat.clone());
    group.add(mesh);
    linkMeshes.push(mesh);
  }

  // ── updatePose ─────────────────────────────────────────────────────────────

  const updatePose = (anglesDeg: number[]): void => {
    try {
      const { matrices } = computeFK(config, anglesDeg);
      let prevPos = new THREE.Vector3(0, 0, 0);

      for (let i = 0; i < n; i++) {
        const mat = matrices[i];
        if (!mat) continue;

        const jointPos = fkPosToThree(mat);
        jointMeshes[i].position.copy(jointPos);

        // Link between prevPos and jointPos
        const dir = new THREE.Vector3().subVectors(jointPos, prevPos);
        const len = dir.length();

        if (len > 0.001) {
          linkMeshes[i].position.copy(prevPos).addScaledVector(dir, 0.5);
          const axis = new THREE.Vector3(0, 1, 0);
          const normalized = dir.clone().normalize();
          const quaternion = new THREE.Quaternion().setFromUnitVectors(
            axis,
            normalized,
          );
          linkMeshes[i].quaternion.copy(quaternion);
          linkMeshes[i].scale.set(1, len, 1);
        }

        prevPos = jointPos.clone();
      }
    } catch {
      // Silently ignore FK errors
    }
  };

  // ── dispose ────────────────────────────────────────────────────────────────

  const dispose = (): void => {
    jointGeo.dispose();
    jointMat.dispose();
    jointMeshes.forEach((m) => {
      (m.material as THREE.Material).dispose();
    });
    linkMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    group.clear();
  };

  return { group, updatePose, dispose };
}

// ─── Ghost Arm Manager ────────────────────────────────────────────────────────

export interface GhostArmManager {
  group: THREE.Group;
  updateSolutions: (config: RobotConfig, solutionAngles: number[][]) => void;
  dispose: () => void;
}

export function createGhostArmManager(): GhostArmManager {
  const group = new THREE.Group();
  let ghosts: GhostArm[] = [];
  let lastConfigId = "";

  const updateSolutions = (
    config: RobotConfig,
    solutionAngles: number[][],
  ): void => {
    // Rebuild if config changed
    if (config.id !== lastConfigId) {
      ghosts.forEach((g) => {
        g.dispose();
        group.remove(g.group);
      });
      ghosts = [];
      lastConfigId = config.id;
    }

    // Add/remove ghosts to match solution count
    while (ghosts.length > solutionAngles.length) {
      const g = ghosts.pop()!;
      g.dispose();
      group.remove(g.group);
    }

    while (ghosts.length < solutionAngles.length) {
      const g = createGhostArm(config, 0.28);
      group.add(g.group);
      ghosts.push(g);
    }

    // Update each ghost pose
    solutionAngles.forEach((angles, i) => {
      ghosts[i].updatePose(angles);
    });
  };

  const dispose = (): void => {
    ghosts.forEach((g) => {
      g.dispose();
      group.remove(g.group);
    });
    ghosts = [];
  };

  return { group, updateSolutions, dispose };
}
