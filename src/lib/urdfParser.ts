import { RobotConfig, JointConfig, JointType } from "@/types/robot";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RawTransform {
  matrix: number[]; // row-major flat 4×4, identity rotation × translation × joint-axis-aligned
  axis: [number, number, number]; // joint rotation/translation axis in local frame
}

export interface URDFParseResult {
  success: boolean;
  config: RobotConfig | null;
  errors: string[];
  warnings: string[];
}

interface URDFJointRaw {
  name: string;
  type: string;
  parent: string;
  child: string;
  xyz: [number, number, number];
  rpy: [number, number, number];
  axis: [number, number, number];
  lowerDeg: number;
  upperDeg: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_CONTINUOUS_LIMIT = 180; // deg, symmetric range for continuous joints
const ROBOT_COLOR = "#D4537E"; // distinct color for imported robots

// ─── Matrix helpers (row-major flat 4×4) ─────────────────────────────────────

function identity4(): number[] {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function multiply4(A: number[], B: number[]): number[] {
  const C = new Array(16).fill(0);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 4; k++) {
        C[i * 4 + j] += A[i * 4 + k] * B[k * 4 + j];
      }
    }
  }
  return C;
}

// Build rotation matrix from RPY (URDF uses extrinsic XYZ, applied as Rz·Ry·Rx)
function rpyToMatrix(roll: number, pitch: number, yaw: number): number[] {
  const cr = Math.cos(roll),
    sr = Math.sin(roll);
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw);

  // R = Rz(yaw) * Ry(pitch) * Rx(roll)
  return [
    cy * cp,
    cy * sp * sr - sy * cr,
    cy * sp * cr + sy * sr,
    0,
    sy * cp,
    sy * sp * sr + cy * cr,
    sy * sp * cr - cy * sr,
    0,
    -sp,
    cp * sr,
    cp * cr,
    0,
    0,
    0,
    0,
    1,
  ];
}

function translationMatrix(x: number, y: number, z: number): number[] {
  return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1];
}

// ─── XML attribute helpers ────────────────────────────────────────────────────

function parseVec3(
  attr: string | null,
  fallback: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  if (!attr) return fallback;
  const parts = attr.trim().split(/\s+/).map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return fallback;
  return [parts[0], parts[1], parts[2]];
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

// ─── Main URDF text → RobotConfig ─────────────────────────────────────────────

export function parseURDF(
  urdfText: string,
  robotName: string = "Imported Robot",
): URDFParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let xmlDoc: Document;
  try {
    const parser = new DOMParser();
    xmlDoc = parser.parseFromString(urdfText, "application/xml");
    const parserError = xmlDoc.querySelector("parsererror");
    if (parserError) {
      errors.push(
        "XML is malformed: " + parserError.textContent?.slice(0, 200),
      );
      return { success: false, config: null, errors, warnings };
    }
  } catch (e) {
    errors.push(
      "Failed to parse XML: " + (e instanceof Error ? e.message : String(e)),
    );
    return { success: false, config: null, errors, warnings };
  }

  const robotEl = xmlDoc.querySelector("robot");
  if (!robotEl) {
    errors.push(
      "No <robot> root element found — this doesn't look like a URDF file.",
    );
    return { success: false, config: null, errors, warnings };
  }

  const jointEls = Array.from(robotEl.querySelectorAll(":scope > joint"));
  if (jointEls.length === 0) {
    errors.push("No <joint> elements found in the URDF.");
    return { success: false, config: null, errors, warnings };
  }

  // ── Parse all joints into raw structures ────────────────────────────────
  const joints: URDFJointRaw[] = [];

  for (const jointEl of jointEls) {
    const name = jointEl.getAttribute("name") ?? "unnamed";
    const type = jointEl.getAttribute("type") ?? "fixed";

    const parentEl = jointEl.querySelector("parent");
    const childEl = jointEl.querySelector("child");
    if (!parentEl || !childEl) {
      warnings.push(`Joint "${name}" missing parent/child link — skipped.`);
      continue;
    }
    const parent = parentEl.getAttribute("link") ?? "";
    const child = childEl.getAttribute("link") ?? "";

    const originEl = jointEl.querySelector("origin");
    const xyz = parseVec3(originEl?.getAttribute("xyz") ?? null);
    const rpy = parseVec3(originEl?.getAttribute("rpy") ?? null);

    const axisEl = jointEl.querySelector("axis");
    const axis = parseVec3(axisEl?.getAttribute("xyz") ?? null, [0, 0, 1]);

    const limitEl = jointEl.querySelector("limit");
    let lowerDeg = -DEFAULT_CONTINUOUS_LIMIT;
    let upperDeg = DEFAULT_CONTINUOUS_LIMIT;

    if (type === "prismatic") {
      lowerDeg = limitEl
        ? parseFloat(limitEl.getAttribute("lower") ?? "-0.5")
        : -0.5;
      upperDeg = limitEl
        ? parseFloat(limitEl.getAttribute("upper") ?? "0.5")
        : 0.5;
    } else if (limitEl && type === "revolute") {
      const lowerRad = parseFloat(
        limitEl.getAttribute("lower") ?? String(-Math.PI),
      );
      const upperRad = parseFloat(
        limitEl.getAttribute("upper") ?? String(Math.PI),
      );
      lowerDeg = toDeg(lowerRad);
      upperDeg = toDeg(upperRad);
    }
    // continuous joints keep the default ±180

    joints.push({
      name,
      type,
      parent,
      child,
      xyz,
      rpy,
      axis,
      lowerDeg,
      upperDeg,
    });
  }

  if (joints.length === 0) {
    errors.push(
      "All joints were skipped due to missing parent/child references.",
    );
    return { success: false, config: null, errors, warnings };
  }

  // ── Find root link (never appears as a child) ───────────────────────────
  const childLinks = new Set(joints.map((j) => j.child));
  const parentLinks = new Set(joints.map((j) => j.parent));
  const rootCandidates = [...parentLinks].filter((l) => !childLinks.has(l));

  if (rootCandidates.length === 0) {
    errors.push(
      "Could not determine root link — the joint tree may be cyclic.",
    );
    return { success: false, config: null, errors, warnings };
  }
  if (rootCandidates.length > 1) {
    warnings.push(
      `Multiple root candidates found (${rootCandidates.join(", ")}) — using "${rootCandidates[0]}". Only single-chain robots are supported.`,
    );
  }
  const rootLink = rootCandidates[0];

  // ── Build adjacency: parent link → joint ────────────────────────────────
  const jointsByParent = new Map<string, URDFJointRaw[]>();
  for (const j of joints) {
    if (!jointsByParent.has(j.parent)) jointsByParent.set(j.parent, []);
    jointsByParent.get(j.parent)!.push(j);
  }

  // ── Walk the chain, accumulating fixed-joint transforms ─────────────────
  const orderedJoints: JointConfig[] = [];
  let currentLink = rootLink;
  let accumulatedTransform = identity4();
  let safety = 0;
  const MAX_CHAIN_LENGTH = 30;

  while (safety++ < MAX_CHAIN_LENGTH) {
    const children = jointsByParent.get(currentLink);
    if (!children || children.length === 0) break;

    if (children.length > 1) {
      warnings.push(
        `Link "${currentLink}" has ${children.length} child joints — branching robots aren't supported. Following the first branch only.`,
      );
    }

    const j = children[0];
    const localR = rpyToMatrix(j.rpy[0], j.rpy[1], j.rpy[2]);
    const localT = translationMatrix(j.xyz[0], j.xyz[1], j.xyz[2]);
    const localTransform = multiply4(localT, localR);

    const combinedTransform = multiply4(accumulatedTransform, localTransform);

    if (j.type === "fixed") {
      // Fold into accumulator, don't create a RoboSim joint
      accumulatedTransform = combinedTransform;
      currentLink = j.child;
      continue;
    }

    // Movable joint — emit it, reset accumulator
    const jointType: JointType =
      j.type === "prismatic" ? "prismatic" : "revolute";

    orderedJoints.push({
      name: j.name,
      min: parseFloat(j.lowerDeg.toFixed(2)),
      max: parseFloat(j.upperDeg.toFixed(2)),
      jointType,
      // DH params are unused for raw-transform joints but required by the type —
      // store zeros; actual geometry comes from rawTransform below.
      dhParams: { a: 0, d: 0, alpha: 0, theta: 0 },
      rawTransform: combinedTransform,
      rawAxis: j.axis,
    } as JointConfig);

    accumulatedTransform = identity4();
    currentLink = j.child;
  }

  if (safety >= MAX_CHAIN_LENGTH) {
    errors.push(
      `Chain exceeded ${MAX_CHAIN_LENGTH} links — possible cycle in the URDF.`,
    );
    return { success: false, config: null, errors, warnings };
  }

  if (orderedJoints.length === 0) {
    errors.push(
      "No movable (revolute/prismatic/continuous) joints found — robot has no DOF.",
    );
    return { success: false, config: null, errors, warnings };
  }

  if (orderedJoints.length > 8) {
    warnings.push(
      `Robot has ${orderedJoints.length} DOF — RoboSim is tested up to 6-7 DOF. Performance may degrade.`,
    );
  }

  const config: RobotConfig = {
    id: `urdf-${Date.now()}`,
    name: robotName,
    dof: orderedJoints.length,
    color: ROBOT_COLOR,
    joints: orderedJoints,
  };

  return { success: true, config, errors, warnings };
}
