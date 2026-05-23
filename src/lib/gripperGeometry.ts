import * as THREE from "three";

export interface GripperGeometry {
  group: THREE.Group;
  setOpenAmount: (amount: number) => void; // 0=closed, 1=open
  dispose: () => void;
}

// ─── Materials ────────────────────────────────────────────────────────────────

const matBody = () =>
  new THREE.MeshStandardMaterial({
    color: "#2a2a2a",
    metalness: 0.9,
    roughness: 0.15,
  });

const matFinger = () =>
  new THREE.MeshStandardMaterial({
    color: "#7F77DD",
    emissive: "#7F77DD",
    emissiveIntensity: 0.15,
    metalness: 0.8,
    roughness: 0.2,
  });

const matTip = () =>
  new THREE.MeshStandardMaterial({
    color: "#1D9E75",
    emissive: "#1D9E75",
    emissiveIntensity: 0.2,
    metalness: 0.5,
    roughness: 0.4,
  });

// ─── Builder ──────────────────────────────────────────────────────────────────

export function createGripper(): GripperGeometry {
  const group = new THREE.Group();

  // ── Wrist connector (cylinder connecting arm to gripper) ──────────────────
  const wristGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.08, 16);
  const wristMat = matBody();
  const wrist = new THREE.Mesh(wristGeo, wristMat);
  wrist.position.y = 0.04;
  group.add(wrist);

  // ── Palm (main gripper body) ──────────────────────────────────────────────
  const palmGeo = new THREE.BoxGeometry(0.12, 0.06, 0.06);
  const palmMat = matBody();
  const palm = new THREE.Mesh(palmGeo, palmMat);
  palm.position.y = -0.01;
  group.add(palm);

  // ── Rail (horizontal bar fingers slide on) ────────────────────────────────
  const railGeo = new THREE.BoxGeometry(0.14, 0.012, 0.012);
  const railMat = new THREE.MeshStandardMaterial({
    color: "#444444",
    metalness: 0.95,
    roughness: 0.1,
  });
  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.y = -0.045;
  group.add(rail);

  // ── Left finger group ─────────────────────────────────────────────────────
  const leftGroup = new THREE.Group();
  leftGroup.position.set(-0.035, -0.045, 0);

  // Finger base
  const fingerBaseGeo = new THREE.BoxGeometry(0.022, 0.016, 0.04);
  const leftBase = new THREE.Mesh(fingerBaseGeo, matFinger());
  leftBase.position.y = -0.008;
  leftGroup.add(leftBase);

  // Finger shaft (long part)
  const fingerShaftGeo = new THREE.BoxGeometry(0.018, 0.1, 0.032);
  const leftShaft = new THREE.Mesh(fingerShaftGeo, matFinger());
  leftShaft.position.y = -0.066;
  leftGroup.add(leftShaft);

  // Finger tip (rubber pad)
  const fingerTipGeo = new THREE.BoxGeometry(0.014, 0.022, 0.028);
  const leftTip = new THREE.Mesh(fingerTipGeo, matTip());
  leftTip.position.set(0.004, -0.127, 0);
  leftGroup.add(leftTip);

  group.add(leftGroup);

  // ── Right finger group (mirror of left) ───────────────────────────────────
  const rightGroup = new THREE.Group();
  rightGroup.position.set(0.035, -0.045, 0);

  const rightBase = new THREE.Mesh(fingerBaseGeo, matFinger());
  rightBase.position.y = -0.008;
  rightGroup.add(rightBase);

  const rightShaft = new THREE.Mesh(fingerShaftGeo, matFinger());
  rightShaft.position.y = -0.066;
  rightGroup.add(rightShaft);

  const rightTip = new THREE.Mesh(fingerTipGeo, matTip());
  rightTip.position.set(-0.004, -0.127, 0);
  rightGroup.add(rightTip);

  group.add(rightGroup);

  // ── Fingertip light (subtle glow when open) ───────────────────────────────
  const gripLight = new THREE.PointLight("#1D9E75", 0, 0.5);
  gripLight.position.set(0, -0.13, 0);
  group.add(gripLight);

  // ── Open/close control ────────────────────────────────────────────────────
  // amount: 0 = fully closed, 1 = fully open
  // Max spread per finger = 0.04 units each side

  const MAX_SPREAD = 0.045;
  const CLOSED_X = 0.035;

  const setOpenAmount = (amount: number) => {
    const t = Math.max(0, Math.min(1, amount));
    const spread = t * MAX_SPREAD;

    leftGroup.position.x = -(CLOSED_X + spread);
    rightGroup.position.x = CLOSED_X + spread;

    // Glow when open
    gripLight.intensity = t * 0.6;

    // Tip emissive intensity increases when open
    (leftTip.material as THREE.MeshStandardMaterial).emissiveIntensity =
      0.1 + t * 0.5;
    (rightTip.material as THREE.MeshStandardMaterial).emissiveIntensity =
      0.1 + t * 0.5;
  };

  // Start closed
  setOpenAmount(0);

  // ── Dispose ───────────────────────────────────────────────────────────────
  const dispose = () => {
    [
      wristGeo,
      palmGeo,
      railGeo,
      fingerBaseGeo,
      fingerShaftGeo,
      fingerTipGeo,
    ].forEach((g) => g.dispose());
    [wristMat, palmMat].forEach((m) => m.dispose());
  };

  return { group, setOpenAmount, dispose };
}
