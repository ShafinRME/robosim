import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { computeFK } from "./forwardKinematics";

export interface WorkspaceVisualizer {
  group: THREE.Group;
  generate: (config: RobotConfig, samples?: number) => void;
  show: () => void;
  hide: () => void;
  toggle: () => void;
  isVisible: () => boolean;
  dispose: () => void;
}

// Color based on height (Z in FK space)
function heightToColor(z: number, zMin: number, zMax: number): THREE.Color {
  // Guard against a zero-height-range robot (e.g. a fully planar arm,
  // where every sampled point has identical Y) — without this, (z-zMin)/
  // (zMax-zMin) divides by zero, producing NaN, which lerpColors silently
  // turns into black points instead of a valid color.
  const range = zMax - zMin;
  const t = range === 0 ? 0.5 : Math.max(0, Math.min(1, (z - zMin) / range));
  // Blue (low) → Purple (mid) → Orange (high)
  if (t < 0.5) {
    return new THREE.Color().lerpColors(
      new THREE.Color(0x3b82f6), // blue
      new THREE.Color(0x7f77dd), // purple
      t * 2,
    );
  } else {
    return new THREE.Color().lerpColors(
      new THREE.Color(0x7f77dd), // purple
      new THREE.Color(0xf97316), // orange
      (t - 0.5) * 2,
    );
  }
}

export function createWorkspaceVisualizer(): WorkspaceVisualizer {
  const group = new THREE.Group();
  group.visible = false;

  let pointsObject: THREE.Points | null = null;

  const generate = (config: RobotConfig, samples = 3000) => {
    // Dispose old
    if (pointsObject) {
      pointsObject.geometry.dispose();
      (pointsObject.material as THREE.Material).dispose();
      group.remove(pointsObject);
      pointsObject = null;
    }

    const positions: number[] = [];
    const colors: number[] = [];

    const n = config.joints.length;
    const zValues: number[] = [];

    // Sample random joint configurations
    const rawPoints: [number, number, number][] = [];

    for (let s = 0; s < samples; s++) {
      // Random angles within joint limits
      const angles = config.joints.map((joint) => {
        const range = joint.max - joint.min;
        return joint.min + Math.random() * range;
      });

      const { pose } = computeFK(config, angles);

      // FK: x,y,z — map to Three.js: x=FK.x, y=FK.z, z=FK.y
      const sceneX = pose.x;
      const sceneY = pose.z; // FK Z is up → Three.js Y
      const sceneZ = pose.y; // FK Y → Three.js Z

      rawPoints.push([sceneX, sceneY, sceneZ]);
      zValues.push(sceneY); // use Three.js Y (height) for coloring
    }

    const zMin = Math.min(...zValues);
    const zMax = Math.max(...zValues);

    for (const [x, y, z] of rawPoints) {
      positions.push(x, y, z);
      const col = heightToColor(y, zMin, zMax);
      colors.push(col.r, col.g, col.b);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.04,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
    });

    pointsObject = new THREE.Points(geometry, material);
    group.add(pointsObject);
  };

  const show = () => {
    group.visible = true;
  };
  const hide = () => {
    group.visible = false;
  };
  const toggle = () => {
    group.visible = !group.visible;
  };
  const isVisible = () => group.visible;

  const dispose = () => {
    if (pointsObject) {
      pointsObject.geometry.dispose();
      (pointsObject.material as THREE.Material).dispose();
    }
  };

  return { group, generate, show, hide, toggle, isVisible, dispose };
}
