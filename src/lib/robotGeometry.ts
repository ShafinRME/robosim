import * as THREE from "three";
import { RobotConfig } from "@/types/robot";

export interface RobotArm {
  rootGroup: THREE.Group;
  jointGroups: THREE.Group[];
  endEffectorGroup: THREE.Group;
}

const MAT_JOINT = (color: string) =>
  new THREE.MeshStandardMaterial({
    color,
    metalness: 0.8,
    roughness: 0.2,
    emissive: color,
    emissiveIntensity: 0.2,
  });

const MAT_LINK = () =>
  new THREE.MeshStandardMaterial({
    color: "#aaaaaa",
    metalness: 0.9,
    roughness: 0.1,
  });

const MAT_BASE = new THREE.MeshStandardMaterial({
  color: "#222222",
  metalness: 0.9,
  roughness: 0.2,
});

function makeJoint(color: string) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 16, 16),
    MAT_JOINT(color),
  );
}

function makeLink(len: number, axis: "y" | "x") {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, len, 12),
    MAT_LINK(),
  );
  if (axis === "y") {
    mesh.position.y = len / 2;
  } else {
    mesh.rotation.z = Math.PI / 2;
    mesh.position.x = len / 2;
  }
  mesh.castShadow = true;
  return mesh;
}

function makeEndEffector() {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16),
    new THREE.MeshStandardMaterial({
      color: "#7F77DD",
      emissive: "#7F77DD",
      emissiveIntensity: 0.4,
      metalness: 0.9,
      roughness: 0.1,
    }),
  );
  g.add(plate);
  [-0.035, 0.035].forEach((x) => {
    const f = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.07, 0.012),
      new THREE.MeshStandardMaterial({ color: "#888888" }),
    );
    f.position.set(x, -0.045, 0);
    g.add(f);
  });
  return g;
}

// Arm definition — each entry is one joint
// parentAxis: which axis the PARENT link extended along
// so THIS joint sits at the tip of that link
// rotAxis: which axis THIS joint rotates around
// linkLen: how long the link FROM this joint is
// linkAxis: which direction this joint's link extends
const ARM_DEF = [
  { py: 0.03, px: 0, rotAxis: "y", linkLen: 0.27, linkAxis: "y" },
  { py: 0.27, px: 0, rotAxis: "z", linkLen: 1.2, linkAxis: "x" },
  { py: 0, px: 1.2, rotAxis: "z", linkLen: 1.0, linkAxis: "x" },
  { py: 0, px: 1.0, rotAxis: "z", linkLen: 0.3, linkAxis: "y" },
  { py: 0.3, px: 0, rotAxis: "y", linkLen: 0.25, linkAxis: "y" },
  { py: 0.25, px: 0, rotAxis: "z", linkLen: 0.2, linkAxis: "y" },
] as const;

export function buildRobotArm(config: RobotConfig): RobotArm {
  const rootGroup = new THREE.Group();
  const jointGroups: THREE.Group[] = [];

  // Base platform
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.18, 0.06, 24),
    MAT_BASE,
  );
  base.castShadow = true;
  base.receiveShadow = true;
  rootGroup.add(base);

  // Build chain — each pivot is child of previous pivot
  let parent: THREE.Group = rootGroup;

  for (let i = 0; i < config.joints.length; i++) {
    const def = ARM_DEF[i];

    // Pivot positioned at tip of parent's link
    const pivot = new THREE.Group();
    pivot.position.set(def.px, def.py, 0);
    parent.add(pivot);
    jointGroups.push(pivot);

    // Joint sphere
    pivot.add(makeJoint(config.color));

    // Link extending from this joint
    pivot.add(makeLink(def.linkLen, def.linkAxis));

    // Next joint's parent is THIS pivot
    parent = pivot;
  }

  // End effector
  const ee = makeEndEffector();
  const lastDef = ARM_DEF[ARM_DEF.length - 1];
  if (lastDef.linkAxis === "y") {
    ee.position.y = lastDef.linkLen;
  } else {
    ee.position.x = lastDef.linkLen;
  }
  parent.add(ee);

  return { rootGroup, jointGroups, endEffectorGroup: ee };
}

export function setJointAngles(arm: RobotArm, angles: number[]): void {
  const rotAxes = ["y", "z", "z", "z", "y", "z"] as const;
  for (let i = 0; i < Math.min(angles.length, arm.jointGroups.length); i++) {
    const rad = (angles[i] * Math.PI) / 180;
    arm.jointGroups[i].rotation.set(0, 0, 0);
    arm.jointGroups[i].rotation[rotAxes[i]] = rad;
  }
}
