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

    // Camera
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(3, 2.5, 3);
    camera.lookAt(0.5, 1.2, 0);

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
    controls.target.set(0.5, 1.2, 0);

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
    // Only apply singularity highlight when no collision active
    if (collisionSeverity !== "none") return;
    armDHRef.current.setSingularityState(
      singularityAffectedJoints,
      singularitySeverity,
    );
  }, [singularityAffectedJoints, singularitySeverity, collisionSeverity]);

  return (
    <div
      ref={mountRef}
      style={{
        width: "100%",
        height: "100vh",
        display: "block",
        overflow: "hidden",
      }}
    />
  );
}
