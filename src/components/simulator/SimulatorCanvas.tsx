"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DHRobotArm } from "@/lib/dhGeometry";
import { createTargetMarker, TargetMarker } from "@/lib/targetMarker";
import {
  createWorkspaceVisualizer,
  WorkspaceVisualizer,
} from "@/lib/workspaceVisualizer";
import {
  createDHFrameVisualizer,
  DHFrameVisualizer,
} from "@/lib/dhFrameVisualizer";
import { WorkspaceStats } from "@/lib/workspaceAnalyzer";
import { createGhostArmManager, GhostArmManager } from "@/lib/ghostArmRenderer";
import { RobotConfig } from "@/types/robot";
import {
  RobotInstance,
  buildInstanceArm,
  updateGhostArm,
  removeInstanceArm,
  applyGhostTint,
  applyActiveHighlight,
  createInstanceLabel,
} from "@/lib/multiRobotManager";

interface SimulatorCanvasProps {
  onInit: () => DHRobotArm;
  anglesRef: React.RefObject<number[]>;
  ikTarget?: { x: number; y: number; z: number };
  ikStatus?: "idle" | "solved" | "failed";
  showWorkspace?: boolean;
  collisionSeverity?: "none" | "warning" | "critical";
  config: RobotConfig;
  singularityAffectedJoints?: number[];
  singularitySeverity?: number;
  showDHFrames?: boolean;
  compareWorkspaces?: Map<string, WorkspaceStats>;
  visibleWorkspaces?: Set<string>;
  ghostSolutions?: number[][];
  // Pick and place object
  pickPlaceObjectPos?: { x: number; y: number; z: number } | null;
  pickPlaceObjectState?: "at_pick" | "held" | "at_place" | null;
  pickMarkerPos?: { x: number; y: number; z: number } | null;
  placeMarkerPos?: { x: number; y: number; z: number } | null;
  proximityTargets?: Array<{ x: number; y: number; z: number; label: string }>;
  proximityActive?: boolean;
  multiRobotInstances?: RobotInstance[];
  activeInstanceId?: string | null;
  // Optional height override — defaults to "100vh" so the main simulator
  // page (which doesn't pass this) is unaffected. Needed for embedding a
  // constrained-size view inside non-fullscreen contexts like tutorials.
  height?: string;
}

export default function SimulatorCanvas({
  onInit,
  anglesRef,
  config,
  ikTarget,
  ikStatus = "idle",
  showWorkspace = false,
  collisionSeverity = "none",
  singularityAffectedJoints = [],
  singularitySeverity = 0,
  showDHFrames = false,
  compareWorkspaces,
  visibleWorkspaces,
  ghostSolutions = [],
  pickPlaceObjectPos,
  pickPlaceObjectState,
  pickMarkerPos,
  placeMarkerPos,
  proximityTargets = [],
  proximityActive = false,
  multiRobotInstances = [],
  activeInstanceId,
  height = "100vh",
}: SimulatorCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);
  const markerRef = useRef<TargetMarker | null>(null);
  const clockRef = useRef({ getElapsed: 0, lastTime: 0 });
  const workspaceRef = useRef<WorkspaceVisualizer | null>(null);
  const armDHRef = useRef<import("@/lib/dhGeometry").DHRobotArm | null>(null);
  const dhFramesRef = useRef<DHFrameVisualizer | null>(null);
  const comparePointsRef = useRef<Map<string, THREE.Points>>(new Map());
  const sceneRef = useRef<THREE.Scene | null>(null);
  const ghostManagerRef = useRef<GhostArmManager | null>(null);
  const pickPlaceObjectRef = useRef<THREE.Mesh | null>(null);
  const pickPlaceObjectMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pickMarkerRef = useRef<THREE.Mesh | null>(null);
  const placeMarkerRef = useRef<THREE.Mesh | null>(null);
  const proximityMarkerRefs = useRef<THREE.Mesh[]>([]);
  const proximityMarkerMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const instanceArmsRef = useRef<
    Map<
      string,
      {
        arm: import("@/lib/dhGeometry").DHRobotArm;
        label: THREE.Sprite;
      }
    >
  >(new Map());
  const activeInstanceIdRef = useRef<string | null>(null);
  // Survives across forced scene re-inits (e.g. when onInit's identity
  // changes because a DH edit rebuilt the arm geometry) so the user's
  // camera orbit/zoom isn't wiped back to the default view every time.
  const cameraStateRef = useRef<{
    position: THREE.Vector3;
    target: THREE.Vector3;
  } | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    if (initializedRef.current) return;
    initializedRef.current = true;

    const mount = mountRef.current;
    const width = mount.clientWidth;
    const height = mount.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0a0a0a");
    scene.fog = new THREE.FogExp2("#0a0a0a", 0.05);
    sceneRef.current = scene;

    // Camera — restore the last known position/orbit if this is a forced
    // re-init (e.g. DH edit rebuilding geometry), otherwise use defaults.
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    if (cameraStateRef.current) {
      camera.position.copy(cameraStateRef.current.position);
    } else {
      camera.position.set(3, 2.5, 3);
      camera.lookAt(0.5, 1.2, 0);
    }

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    mount.appendChild(renderer.domElement);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2;
    controls.maxDistance = 20;
    controls.target.copy(
      cameraStateRef.current?.target ?? new THREE.Vector3(0.5, 1.2, 0),
    );

    // Lighting
    const ambientLight = new THREE.AmbientLight("#ffffff", 0.4);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight("#ffffff", 1);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    const purpleLight = new THREE.PointLight("#7F77DD", 3, 15);
    purpleLight.position.set(-3, 4, -3);
    scene.add(purpleLight);

    const blueLight = new THREE.PointLight("#4488ff", 1, 10);
    blueLight.position.set(3, -1, 3);
    scene.add(blueLight);

    // Grid + Axes
    const grid = new THREE.GridHelper(10, 20, "#333333", "#1a1a1a");
    scene.add(grid);

    const axesHelper = new THREE.AxesHelper(1.5);
    scene.add(axesHelper);

    /// Build robot arm via hook
    const arm = onInit();
    armDHRef.current = arm;
    arm.rootGroup.position.set(0, 0, 0);
    scene.add(arm.rootGroup);

    // Target marker
    const marker = createTargetMarker();
    markerRef.current = marker;
    scene.add(marker.group);

    // Workspace visualizer
    const workspace = createWorkspaceVisualizer();
    workspaceRef.current = workspace;
    scene.add(workspace.group);

    // DH Frame visualizer
    const dhFrames = createDHFrameVisualizer();
    dhFramesRef.current = dhFrames;
    scene.add(dhFrames.group);

    // Ghost arm manager
    const ghostManager = createGhostArmManager();
    ghostManagerRef.current = ghostManager;
    scene.add(ghostManager.group);

    // Pick and place object cube
    const objGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const objMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 0.4,
      metalness: 0.3,
      roughness: 0.5,
    });
    const objMesh = new THREE.Mesh(objGeo, objMat);
    objMesh.castShadow = true;
    objMesh.visible = false; // hidden until pick-place starts
    scene.add(objMesh);
    pickPlaceObjectRef.current = objMesh;
    pickPlaceObjectMatRef.current = objMat;

    // Pick position marker — green diamond
    const pickMarkerGeo = new THREE.OctahedronGeometry(0.08);
    const pickMarkerMat = new THREE.MeshStandardMaterial({
      color: 0x1d9e75,
      emissive: 0x0a4a32,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.85,
    });
    const pickMarkerMesh = new THREE.Mesh(pickMarkerGeo, pickMarkerMat);
    pickMarkerMesh.visible = false;
    scene.add(pickMarkerMesh);
    pickMarkerRef.current = pickMarkerMesh;

    // Place position marker — purple diamond
    const placeMarkerGeo = new THREE.OctahedronGeometry(0.08);
    const placeMarkerMat = new THREE.MeshStandardMaterial({
      color: 0x7f77dd,
      emissive: 0x3a3580,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.85,
    });
    const placeMarkerMesh = new THREE.Mesh(placeMarkerGeo, placeMarkerMat);
    placeMarkerMesh.visible = false;
    scene.add(placeMarkerMesh);
    placeMarkerRef.current = placeMarkerMesh;

    // Proximity target markers — up to 5 small spheres
    for (let i = 0; i < 5; i++) {
      const geo = new THREE.SphereGeometry(0.05, 12, 12);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0x92400e,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.8,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      scene.add(mesh);
      proximityMarkerRefs.current.push(mesh);
      proximityMarkerMatsRef.current.push(mat);
    }

    // Animation loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const now = performance.now() / 1000;
      const delta = now - (clockRef.current.lastTime || now);
      clockRef.current.lastTime = now;
      if (markerRef.current) {
        markerRef.current.animate(delta);
      }
      // Slowly rotate pick-place object and markers
      if (pickPlaceObjectRef.current?.visible) {
        pickPlaceObjectRef.current.rotation.y += delta * 1.2;
      }

      // Update active instance arm every frame from anglesRef
      // This gives real-time joint control without waiting for React re-renders
      const activeId = activeInstanceIdRef.current;
      if (activeId && anglesRef.current) {
        const entry = instanceArmsRef.current.get(activeId);
        if (entry) {
          entry.arm.updatePose(anglesRef.current);
        }
      }
      if (pickMarkerRef.current?.visible) {
        pickMarkerRef.current.rotation.y += delta * 1.5;
        pickMarkerRef.current.rotation.x += delta * 0.8;
      }
      if (placeMarkerRef.current?.visible) {
        placeMarkerRef.current.rotation.y -= delta * 1.5;
        placeMarkerRef.current.rotation.x -= delta * 0.8;
      }
      // Pulse proximity markers
      proximityMarkerRefs.current.forEach((mesh, i) => {
        if (mesh.visible) {
          const mat = proximityMarkerMatsRef.current[i];
          if (mat) {
            mat.emissiveIntensity =
              0.5 + 0.5 * Math.sin(performance.now() / 400 + i * 1.2);
          }
        }
      });
      // Update DH frames every frame
      if (dhFramesRef.current && anglesRef.current) {
        dhFramesRef.current.update(config, anglesRef.current);
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize
    const handleResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => {
      // Save camera state before teardown so the next re-init (if any)
      // can restore the user's view instead of resetting to defaults.
      cameraStateRef.current = {
        position: camera.position.clone(),
        target: controls.target.clone(),
      };
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
      if (markerRef.current) {
        markerRef.current.dispose();
        markerRef.current = null;
      }
      if (workspaceRef.current) {
        workspaceRef.current.dispose();
        workspaceRef.current = null;
      }
      if (dhFramesRef.current) {
        dhFramesRef.current.dispose();
        dhFramesRef.current = null;
      }
      if (ghostManagerRef.current) {
        ghostManagerRef.current.dispose();
        ghostManagerRef.current = null;
      }
      if (pickPlaceObjectRef.current) {
        objGeo.dispose();
        objMat.dispose();
        pickPlaceObjectRef.current = null;
        pickPlaceObjectMatRef.current = null;
      }
      pickMarkerGeo.dispose();
      pickMarkerMat.dispose();
      placeMarkerGeo.dispose();
      placeMarkerMat.dispose();
      pickMarkerRef.current = null;
      placeMarkerRef.current = null;
      proximityMarkerRefs.current.forEach((mesh, i) => {
        mesh.geometry.dispose();
        proximityMarkerMatsRef.current[i]?.dispose();
      });
      proximityMarkerRefs.current = [];
      proximityMarkerMatsRef.current = [];
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      initializedRef.current = false;
    };
  }, [onInit]);

  // Update marker position + status whenever ikTarget changes
  useEffect(() => {
    if (!markerRef.current || !ikTarget) return;
    markerRef.current.update(ikTarget.x, ikTarget.y, ikTarget.z, ikStatus);
  }, [ikTarget, ikStatus]);

  // Generate + toggle workspace when showWorkspace changes
  useEffect(() => {
    if (!workspaceRef.current) return;
    if (showWorkspace) {
      // Generate if not yet done (first time showing)
      workspaceRef.current.generate(config, 4000);
      workspaceRef.current.show();
    } else {
      workspaceRef.current.hide();
    }
  }, [showWorkspace, config]);

  // Apply collision visual state to arm
  useEffect(() => {
    if (!armDHRef.current) return;
    armDHRef.current.setCollisionState(collisionSeverity);
  }, [collisionSeverity]);

  // Update compare workspace point clouds
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Remove old point clouds
    comparePointsRef.current.forEach((points) => {
      scene.remove(points);
      points.geometry.dispose();
      (points.material as THREE.Material).dispose();
    });
    comparePointsRef.current.clear();

    if (!compareWorkspaces || !visibleWorkspaces) return;

    // Add new point clouds for visible workspaces
    visibleWorkspaces.forEach((robotId) => {
      const stats = compareWorkspaces.get(robotId);
      if (!stats) return;

      const positions = new Float32Array(stats.points.length * 3);
      stats.points.forEach((pt, i) => {
        positions[i * 3] = pt.x;
        positions[i * 3 + 1] = pt.y;
        positions[i * 3 + 2] = pt.z;
      });

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3),
      );

      const material = new THREE.PointsMaterial({
        color: new THREE.Color(stats.color),
        size: 0.04,
        transparent: true,
        opacity: 0.6,
        sizeAttenuation: true,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);
      comparePointsRef.current.set(robotId, points);
    });
  }, [compareWorkspaces, visibleWorkspaces]);

  // Update ghost arm solutions
  useEffect(() => {
    if (!ghostManagerRef.current) return;
    ghostManagerRef.current.updateSolutions(config, ghostSolutions);
  }, [ghostSolutions, config]);

  // Toggle DH frames visibility
  useEffect(() => {
    if (!dhFramesRef.current) return;
    if (showDHFrames) {
      dhFramesRef.current.show();
    } else {
      dhFramesRef.current.hide();
    }
  }, [showDHFrames]);

  // Apply singularity visual state to arm
  useEffect(() => {
    if (!armDHRef.current) return;
    if (collisionSeverity !== "none") return;
    armDHRef.current.setSingularityState(
      singularityAffectedJoints,
      singularitySeverity,
    );
  }, [singularityAffectedJoints, singularitySeverity, collisionSeverity]);

  // Hide/show main arm in multi-robot mode
  useEffect(() => {
    if (!armDHRef.current) return;
    armDHRef.current.rootGroup.visible = multiRobotInstances.length === 0;
  }, [multiRobotInstances.length]);

  // Update pick-place object position + state color
  useEffect(() => {
    const mesh = pickPlaceObjectRef.current;
    const mat = pickPlaceObjectMatRef.current;
    if (!mesh || !mat) return;

    if (!pickPlaceObjectPos || !pickPlaceObjectState) {
      mesh.visible = false;
      return;
    }

    mesh.visible = true;

    // FK convention: x=sideways, y=depth, z=UP
    // Three.js convention: x=right, y=UP, z=toward camera
    // Same mapping as targetMarker: Three.js(x,y,z) = FK(x, z, -y)
    // Offset +0.06 in Three.js Y so cube sits ON the surface not inside it
    mesh.position.set(
      pickPlaceObjectPos.x,
      pickPlaceObjectPos.z + 0.06,
      pickPlaceObjectPos.y,
    );

    // Color by state
    if (pickPlaceObjectState === "at_pick") {
      mat.color.setHex(0xfbbf24); // amber — waiting
      mat.emissive.setHex(0x92400e);
      mat.emissiveIntensity = 0.4;
    } else if (pickPlaceObjectState === "held") {
      mat.color.setHex(0x1d9e75); // green — being carried
      mat.emissive.setHex(0x0a4a32);
      mat.emissiveIntensity = 0.6;
    } else if (pickPlaceObjectState === "at_place") {
      mat.color.setHex(0x7f77dd); // purple — placed
      mat.emissive.setHex(0x3a3580);
      mat.emissiveIntensity = 0.4;
    }
  }, [pickPlaceObjectPos, pickPlaceObjectState]);

  // Keep activeInstanceIdRef current for animation loop
  useEffect(() => {
    activeInstanceIdRef.current = activeInstanceId ?? null;
  }, [activeInstanceId]);

  // Update pick position marker
  useEffect(() => {
    const mesh = pickMarkerRef.current;
    if (!mesh) return;
    if (!pickMarkerPos) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mesh.position.set(pickMarkerPos.x, pickMarkerPos.z, pickMarkerPos.y);
  }, [pickMarkerPos]);

  // Update place position marker
  useEffect(() => {
    const mesh = placeMarkerRef.current;
    if (!mesh) return;
    if (!placeMarkerPos) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mesh.position.set(placeMarkerPos.x, placeMarkerPos.z, placeMarkerPos.y);
  }, [placeMarkerPos]);

  // Update proximity target markers
  useEffect(() => {
    proximityMarkerRefs.current.forEach((mesh, i) => {
      const target = proximityActive ? proximityTargets[i] : undefined;
      if (!target) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      // Same coordinate mapping as targetMarker: Three.js(x,y,z) = FK(x,z,y)
      mesh.position.set(target.x, target.z, target.y);
    });
  }, [proximityTargets, proximityActive]);

  // ── Multi-robot instance rendering ────────────────────────────
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const currentIds = new Set(multiRobotInstances.map((i) => i.instanceId));
    const existingIds = new Set(instanceArmsRef.current.keys());

    // Remove instances no longer in list
    existingIds.forEach((id) => {
      if (!currentIds.has(id)) {
        const entry = instanceArmsRef.current.get(id);
        if (entry) {
          removeInstanceArm(entry.arm, scene);
          scene.remove(entry.label);
          entry.label.material.map?.dispose();
          (entry.label.material as THREE.SpriteMaterial).dispose();
        }
        instanceArmsRef.current.delete(id);
      }
    });

    // Add or update instances
    multiRobotInstances.forEach((instance) => {
      const isActive = instance.instanceId === activeInstanceId;

      if (!instanceArmsRef.current.has(instance.instanceId)) {
        // Build new arm
        const arm = buildInstanceArm(instance, scene);
        arm.updatePose(instance.angles);

        // Apply tint
        if (isActive) {
          applyActiveHighlight(arm, instance.color);
        } else {
          applyGhostTint(arm, instance.color, 0.45);
        }

        // Create label sprite
        const label = createInstanceLabel(instance.label, instance.color);
        arm.rootGroup.add(label);

        instanceArmsRef.current.set(instance.instanceId, { arm, label });
      } else {
        // Update existing arm
        const entry = instanceArmsRef.current.get(instance.instanceId)!;

        // Update position
        entry.arm.rootGroup.position.copy(instance.position);

        // Update pose for ghost arms (active arm is driven by main anglesRef)
        if (!isActive) {
          updateGhostArm(entry.arm, instance.angles);
          applyGhostTint(entry.arm, instance.color, 0.45);
        } else {
          applyActiveHighlight(entry.arm, instance.color);
        }
      }
    });
  }, [multiRobotInstances, activeInstanceId]);

  return (
    <div
      ref={mountRef}
      style={{
        width: "100%",
        height,
        display: "block",
        overflow: "hidden",
      }}
    />
  );
}
