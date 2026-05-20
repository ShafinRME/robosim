import * as THREE from "three";

export interface TargetMarker {
  group: THREE.Group;
  sphere: THREE.Mesh;
  ring1: THREE.Mesh;
  ring2: THREE.Mesh;
  update: (
    x: number,
    y: number,
    z: number,
    status: "idle" | "solved" | "failed",
  ) => void;
  animate: (delta: number) => void;
  dispose: () => void;
}

const COLORS = {
  idle: { main: 0x7f77dd, emissive: 0x4040aa, ring: 0x9988ff },
  solved: { main: 0x22c55e, emissive: 0x116622, ring: 0x44ff88 },
  failed: { main: 0xef4444, emissive: 0x661111, ring: 0xff6666 },
};

export function createTargetMarker(): TargetMarker {
  const group = new THREE.Group();

  // ── Core sphere ──────────────────────────────────────────────
  const sphereGeo = new THREE.SphereGeometry(0.08, 16, 16);
  const sphereMat = new THREE.MeshStandardMaterial({
    color: COLORS.idle.main,
    emissive: COLORS.idle.emissive,
    emissiveIntensity: 0.8,
    metalness: 0.3,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const sphere = new THREE.Mesh(sphereGeo, sphereMat);
  group.add(sphere);

  // ── Outer ring 1 (XZ plane) ───────────────────────────────────
  const ringGeo1 = new THREE.TorusGeometry(0.18, 0.008, 8, 32);
  const ringMat1 = new THREE.MeshStandardMaterial({
    color: COLORS.idle.ring,
    emissive: COLORS.idle.ring,
    emissiveIntensity: 0.6,
    transparent: true,
    opacity: 0.7,
  });
  const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
  ring1.rotation.x = Math.PI / 2;
  group.add(ring1);

  // ── Outer ring 2 (XY plane) ───────────────────────────────────
  const ringGeo2 = new THREE.TorusGeometry(0.18, 0.008, 8, 32);
  const ringMat2 = new THREE.MeshStandardMaterial({
    color: COLORS.idle.ring,
    emissive: COLORS.idle.ring,
    emissiveIntensity: 0.6,
    transparent: true,
    opacity: 0.7,
  });
  const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
  group.add(ring2);

  // ── Crosshair lines ───────────────────────────────────────────
  const lineMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.25,
  });

  const makeAxis = (dir: [number, number, number]) => {
    const pts = [
      new THREE.Vector3(...dir).multiplyScalar(-0.25),
      new THREE.Vector3(...dir).multiplyScalar(0.25),
    ];
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      lineMat,
    );
  };

  group.add(makeAxis([1, 0, 0]));
  group.add(makeAxis([0, 1, 0]));
  group.add(makeAxis([0, 0, 1]));

  // ── Point light at marker ─────────────────────────────────────
  const light = new THREE.PointLight(COLORS.idle.ring, 0.8, 2.0);
  group.add(light);

  let time = 0;

  // ── Update position + status color ───────────────────────────
  const update = (
    x: number,
    y: number,
    z: number,
    status: "idle" | "solved" | "failed",
  ) => {
    // FK coords: x=sideways, y=sideways, z=up
    // Three.js scene: x=right, y=up, z=depth
    // Your scene has the arm built in Three.js Y-up space
    // but FK reports in DH Z-up space
    // Map: scene.x = FK.x, scene.y = FK.z, scene.z = FK.y
    group.position.set(x, z, y);

    const c = COLORS[status];
    (sphereMat.color as THREE.Color).setHex(c.main);
    (sphereMat.emissive as THREE.Color).setHex(c.emissive);
    (ringMat1.color as THREE.Color).setHex(c.ring);
    (ringMat1.emissive as THREE.Color).setHex(c.ring);
    (ringMat2.color as THREE.Color).setHex(c.ring);
    (ringMat2.emissive as THREE.Color).setHex(c.ring);
    light.color.setHex(c.ring);
  };

  // ── Animate rings ─────────────────────────────────────────────
  const animate = (delta: number) => {
    time += delta;
    ring1.rotation.z = time * 1.2;
    ring2.rotation.y = time * 0.8;

    // Pulse sphere scale
    const pulse = 1 + 0.08 * Math.sin(time * 3);
    sphere.scale.setScalar(pulse);
    sphereMat.emissiveIntensity = 0.6 + 0.4 * Math.sin(time * 3);
  };

  // ── Cleanup ───────────────────────────────────────────────────
  const dispose = () => {
    sphereGeo.dispose();
    sphereMat.dispose();
    ringGeo1.dispose();
    ringMat1.dispose();
    ringGeo2.dispose();
    ringMat2.dispose();
  };

  return { group, sphere, ring1, ring2, update, animate, dispose };
}
