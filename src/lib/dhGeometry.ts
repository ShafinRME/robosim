import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DHRobotArm {
  rootGroup: THREE.Group;
  jointMeshes: THREE.Mesh[];
  linkMeshes: THREE.Mesh[];
  endEffectorGroup: THREE.Group;
  updatePose: (anglesDeg: number[]) => void;
  dispose: () => void;
}

// ─── Materials ────────────────────────────────────────────────────────────────

function jointMaterial(color: string) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.25,
    metalness: 0.8,
    roughness: 0.2,
  });
}

function linkMaterial() {
  return new THREE.MeshStandardMaterial({
    color: "#aaaaaa",
    metalness: 0.9,
    roughness: 0.15,
  });
}

function eeMaterial() {
  return new THREE.MeshStandardMaterial({
    color: "#7F77DD",
    emissive: "#7F77DD",
    emissiveIntensity: 0.4,
    metalness: 0.9,
    roughness: 0.1,
  });
}

// ─── Convert FK flat Mat4 → THREE.Matrix4 ─────────────────────────────────────
// FK uses row-major flat array
// THREE.Matrix4 uses column-major internally but set() takes row-major

function mat4ToThree(m: number[]): THREE.Matrix4 {
  const t = new THREE.Matrix4();
  t.set(
    m[0],
    m[1],
    m[2],
    m[3],
    m[4],
    m[5],
    m[6],
    m[7],
    m[8],
    m[9],
    m[10],
    m[11],
    m[12],
    m[13],
    m[14],
    m[15],
  );
  return t;
}

// ─── Extract Three.js position from FK matrix ─────────────────────────────────
// FK row-major: translation at [3], [7], [11]
// Map FK(x,y,z) → Three.js(x, z, y)  because FK Z=up, Three.js Y=up

function fkPosToThree(m: number[]): THREE.Vector3 {
  return new THREE.Vector3(m[3], m[11], m[7]);
}

// ─── Build end effector geometry ──────────────────────────────────────────────

function makeEndEffector(color: string): THREE.Group {
  const g = new THREE.Group();

  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16),
    eeMaterial(),
  );
  g.add(plate);

  [-0.035, 0.035].forEach((x) => {
    const finger = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.07, 0.012),
      new THREE.MeshStandardMaterial({ color: "#888888" }),
    );
    finger.position.set(x, -0.045, 0);
    g.add(finger);
  });

  return g;
}

// ─── Main builder ─────────────────────────────────────────────────────────────

export function buildDHRobotArm(config: RobotConfig): DHRobotArm {
  const rootGroup = new THREE.Group();
  const jointMeshes: THREE.Mesh[] = [];
  const linkMeshes: THREE.Mesh[] = [];

  // Base platform
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.18, 0.06, 24),
    new THREE.MeshStandardMaterial({
      color: "#222222",
      metalness: 0.9,
      roughness: 0.2,
    }),
  );
  base.castShadow = true;
  base.receiveShadow = true;
  rootGroup.add(base);

  // Create joint spheres — one per joint
  for (let i = 0; i < config.joints.length; i++) {
    const joint = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 16, 16),
      jointMaterial(config.color),
    );
    joint.castShadow = true;
    rootGroup.add(joint);
    jointMeshes.push(joint);
  }

  // Create link cylinders — one between each pair of joints
  // +1 for base→joint0 link
  for (let i = 0; i < config.joints.length; i++) {
    const link = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 1, 12),
      linkMaterial(),
    );
    link.castShadow = true;
    rootGroup.add(link);
    linkMeshes.push(link);
  }

  // End effector group
  const endEffectorGroup = makeEndEffector(config.color);
  rootGroup.add(endEffectorGroup);

  // ── updatePose: reposition everything from FK matrices ────────────────────

  const updatePose = (anglesDeg: number[]) => {
    const { matrices } = computeFK(config, anglesDeg);

    // Base origin in Three.js space
    const basePos = new THREE.Vector3(0, 0, 0);

    // Previous position starts at base
    let prevPos = basePos.clone();

    for (let i = 0; i < config.joints.length; i++) {
      const mat = matrices[i];
      if (!mat) continue;

      // Joint position from FK matrix
      const jointPos = fkPosToThree(mat);

      // Place joint sphere
      jointMeshes[i].position.copy(jointPos);

      // Place link cylinder between prevPos and jointPos
      const dir = new THREE.Vector3().subVectors(jointPos, prevPos);
      const len = dir.length();

      if (len > 0.001) {
        // Position at midpoint
        linkMeshes[i].position.copy(prevPos).addScaledVector(dir, 0.5);

        // Orient cylinder along direction
        // Cylinder default axis is Y — rotate to align with dir
        const axis = new THREE.Vector3(0, 1, 0);
        const normalized = dir.clone().normalize();
        const quaternion = new THREE.Quaternion().setFromUnitVectors(
          axis,
          normalized,
        );
        linkMeshes[i].quaternion.copy(quaternion);

        // Scale cylinder to link length
        linkMeshes[i].scale.set(1, len, 1);
      }

      prevPos = jointPos.clone();
    }

    // Place end effector at final FK position
    // Use last matrix
    const lastMat = matrices[matrices.length - 1];
    if (lastMat) {
      const eePos = fkPosToThree(lastMat);
      endEffectorGroup.position.copy(eePos);

      // Orient end effector
      // Apply Y-up correction: swap Y and Z axes
      const correctionMatrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
      const threeMat = mat4ToThree(lastMat);
      threeMat.multiply(correctionMatrix);
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scale = new THREE.Vector3();
      threeMat.decompose(pos, quat, scale);
      endEffectorGroup.quaternion.copy(quat);
    }
  };

  // ── dispose ───────────────────────────────────────────────────────────────

  const dispose = () => {
    jointMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    linkMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
  };

  // Initial pose at zero angles
  updatePose(new Array(config.joints.length).fill(0));

  return {
    rootGroup,
    jointMeshes,
    linkMeshes,
    endEffectorGroup,
    updatePose,
    dispose,
  };
}
