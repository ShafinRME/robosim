import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";
import { createGripper, GripperGeometry } from "./gripperGeometry";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DHRobotArm {
  rootGroup: THREE.Group;
  jointMeshes: THREE.Mesh[];
  linkMeshes: THREE.Mesh[];
  endEffectorGroup: THREE.Group;
  gripper: GripperGeometry;
  updatePose: (anglesDeg: number[]) => void;
  setCollisionState: (severity: "none" | "warning" | "critical") => void;
  setSingularityState: (affectedJoints: number[], severity: number) => void;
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

  // End effector group + gripper
  const endEffectorGroup = new THREE.Group();
  const gripper = createGripper();
  endEffectorGroup.add(gripper.group);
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

  // ── Collision visual feedback ─────────────────────────────────────────────

  const COLORS = {
    none: { joint: config.color, link: "#aaaaaa" },
    warning: { joint: "#FBBf24", link: "#c8960a" },
    critical: { joint: "#EF4444", link: "#aa1111" },
  };

  const setCollisionState = (severity: "none" | "warning" | "critical") => {
    const c = COLORS[severity];

    jointMeshes.forEach((mesh) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.set(c.joint);
      mat.emissive.set(c.joint);
      mat.emissiveIntensity =
        severity === "critical" ? 0.6 : severity === "warning" ? 0.4 : 0.2;
    });

    linkMeshes.forEach((mesh) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.set(c.link);
    });
  };

  // ── Singularity visual feedback ───────────────────────────────────────────

  const setSingularityState = (affectedJoints: number[], severity: number) => {
    jointMeshes.forEach((mesh, i) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (affectedJoints.includes(i) && severity > 0) {
        // Pulse between amber and red based on severity
        const color = severity > 0.75 ? "#EF4444" : "#FBBF24";
        mat.color.set(color);
        mat.emissive.set(color);
        mat.emissiveIntensity = 0.3 + severity * 0.5;
      } else {
        // Restore normal color
        mat.color.set(config.color);
        mat.emissive.set(config.color);
        mat.emissiveIntensity = 0.25;
      }
    });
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
    gripper.dispose();
  };

  // Initial pose at zero angles
  updatePose(new Array(config.joints.length).fill(0));

  return {
    rootGroup,
    jointMeshes,
    linkMeshes,
    endEffectorGroup,
    gripper,
    updatePose,
    setCollisionState,
    setSingularityState,
    dispose,
  };
}
