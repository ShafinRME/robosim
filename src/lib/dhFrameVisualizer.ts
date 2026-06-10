import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DHFrameVisualizer {
  group: THREE.Group;
  update: (config: RobotConfig, anglesDeg: number[]) => void;
  show: () => void;
  hide: () => void;
  dispose: () => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ARROW_LENGTH_JOINT = 0.35; // joint frame arrows
const ARROW_LENGTH_BASE = 0.5; // base frame arrows
const ARROW_LENGTH_EE = 0.45; // end effector arrows
const ARROW_HEAD_LENGTH = 0.1;
const ARROW_HEAD_WIDTH = 0.06;
const ARROW_LENGTH_JOINT_THIN = 0.025;

// Axis colors — standard robotics convention
const COLOR_X = 0xef4444; // red
const COLOR_Y = 0x22c55e; // green
const COLOR_Z = 0x3b82f6; // blue

// ─── Create one coordinate frame (3 arrows) ───────────────────────────────────

function createFrame(
  arrowLength: number,
  opacity: number = 1.0,
): {
  group: THREE.Group;
  xArrow: THREE.ArrowHelper;
  yArrow: THREE.ArrowHelper;
  zArrow: THREE.ArrowHelper;
} {
  const group = new THREE.Group();

  const origin = new THREE.Vector3(0, 0, 0);
  const xDir = new THREE.Vector3(1, 0, 0);
  const yDir = new THREE.Vector3(0, 1, 0);
  const zDir = new THREE.Vector3(0, 0, 1);

  const xArrow = new THREE.ArrowHelper(
    xDir,
    origin,
    arrowLength,
    COLOR_X,
    ARROW_HEAD_LENGTH,
    ARROW_HEAD_WIDTH,
  );
  const yArrow = new THREE.ArrowHelper(
    yDir,
    origin,
    arrowLength,
    COLOR_Y,
    ARROW_HEAD_LENGTH,
    ARROW_HEAD_WIDTH,
  );
  const zArrow = new THREE.ArrowHelper(
    zDir,
    origin,
    arrowLength,
    COLOR_Z,
    ARROW_HEAD_LENGTH,
    ARROW_HEAD_WIDTH,
  );

  // Set opacity on all materials
  if (opacity < 1.0) {
    [xArrow, yArrow, zArrow].forEach((arrow) => {
      const line = arrow.line;
      const cone = arrow.cone;
      (line.material as THREE.LineBasicMaterial).transparent = true;
      (line.material as THREE.LineBasicMaterial).opacity = opacity;
      (cone.material as THREE.MeshBasicMaterial).transparent = true;
      (cone.material as THREE.MeshBasicMaterial).opacity = opacity;
    });
  }

  group.add(xArrow, yArrow, zArrow);
  return { group, xArrow, yArrow, zArrow };
}

// ─── Update one frame from FK matrix ─────────────────────────────────────────

// FK row-major flat 4×4:
// [r00 r01 r02 tx]  indices [0  1  2  3 ]
// [r10 r11 r12 ty]  indices [4  5  6  7 ]
// [r20 r21 r22 tz]  indices [8  9  10 11]
//
// Column 0 (X axis of frame): r00,r10,r20 → indices 0,4,8
// Column 1 (Y axis of frame): r01,r11,r21 → indices 1,5,9
// Column 2 (Z axis of frame): r02,r12,r22 → indices 2,6,10
//
// FK→Three.js coordinate mapping:
// Three.js X = FK X (m[3])
// Three.js Y = FK Z (m[11])
// Three.js Z = -FK Y (-m[7])

function updateFrameFromMatrix(
  frame: {
    group: THREE.Group;
    xArrow: THREE.ArrowHelper;
    yArrow: THREE.ArrowHelper;
    zArrow: THREE.ArrowHelper;
  },
  mat: number[],
): void {
  // Position
  const px = mat[3];
  const py = mat[11]; // FK Z → Three Y
  const pz = mat[7]; // FK Y → Three Z (matches dhGeometry.ts)

  frame.group.position.set(px, py, pz);

  // X axis of DH frame (column 0 of rotation)
  // FK col0: r00=mat[0], r10=mat[4], r20=mat[8]
  // Map: Three(x,y,z) = FK(x, z, -y)
  const xxFK = mat[0],
    xyFK = mat[4],
    xzFK = mat[8];
  const xDir = new THREE.Vector3(xxFK, xzFK, xyFK).normalize();

  const yxFK = mat[1],
    yyFK = mat[5],
    yzFK = mat[9];
  const yDir = new THREE.Vector3(yxFK, yzFK, yyFK).normalize();

  const zxFK = mat[2],
    zyFK = mat[6],
    zzFK = mat[10];
  const zDir = new THREE.Vector3(zxFK, zzFK, zyFK).normalize();

  // Guard against zero vectors
  if (xDir.length() > 0.001) frame.xArrow.setDirection(xDir);
  if (yDir.length() > 0.001) frame.yArrow.setDirection(yDir);
  if (zDir.length() > 0.001) frame.zArrow.setDirection(zDir);
}

// ─── Main builder ─────────────────────────────────────────────────────────────

export function createDHFrameVisualizer(): DHFrameVisualizer {
  const group = new THREE.Group();
  group.visible = false;

  // We store frames dynamically — rebuilt when config changes
  let frames: ReturnType<typeof createFrame>[] = [];
  let baseFrame: ReturnType<typeof createFrame> | null = null;
  let eeFrame: ReturnType<typeof createFrame> | null = null;

  // ── Build frames for a given config ───────────────────────────────────────

  function buildFrames(config: RobotConfig): void {
    // Dispose old frames
    disposeFrames();

    // Base frame (world origin)
    baseFrame = createFrame(ARROW_LENGTH_BASE, 1.0);
    group.add(baseFrame.group);

    // Joint frames
    frames = [];
    for (let i = 0; i < config.joints.length; i++) {
      const f = createFrame(ARROW_LENGTH_JOINT, 0.85);
      group.add(f.group);
      frames.push(f);
    }

    // End effector frame
    eeFrame = createFrame(ARROW_LENGTH_EE, 1.0);
    group.add(eeFrame.group);
  }

  // ── Dispose all frames ─────────────────────────────────────────────────────

  function disposeFrames(): void {
    [...frames, baseFrame, eeFrame].forEach((f) => {
      if (!f) return;
      [f.xArrow, f.yArrow, f.zArrow].forEach((arrow) => {
        arrow.line.geometry.dispose();
        (arrow.line.material as THREE.Material).dispose();
        arrow.cone.geometry.dispose();
        (arrow.cone.material as THREE.Material).dispose();
      });
      group.remove(f.group);
    });
    frames = [];
    baseFrame = null;
    eeFrame = null;
  }

  // ── Update all frames from current angles ──────────────────────────────────

  let lastConfigId = "";

  const update = (config: RobotConfig, anglesDeg: number[]): void => {
    // Rebuild frames if robot switched
    if (config.id !== lastConfigId) {
      buildFrames(config);
      lastConfigId = config.id;
    }

    const { matrices } = computeFK(config, anglesDeg);

    // Base frame stays at world origin, identity orientation
    // (no update needed — already at 0,0,0 with default axes)

    // Joint frames
    for (let i = 0; i < config.joints.length; i++) {
      if (frames[i] && matrices[i]) {
        updateFrameFromMatrix(frames[i], matrices[i]);
      }
    }

    // End effector frame (last matrix)
    const lastMat = matrices[matrices.length - 1];
    if (eeFrame && lastMat) {
      updateFrameFromMatrix(eeFrame, lastMat);
    }
  };

  const show = () => {
    group.visible = true;
  };
  const hide = () => {
    group.visible = false;
  };
  const dispose = () => {
    disposeFrames();
  };

  return { group, update, show, hide, dispose };
}
