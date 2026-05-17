"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RobotArm } from "@/lib/robotGeometry";

interface SimulatorCanvasProps {
  onInit: () => RobotArm;
  anglesRef: React.MutableRefObject<number[]>;
}

export default function SimulatorCanvas({
  onInit,
  anglesRef,
}: SimulatorCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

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

    // Build robot arm via hook
    const arm = onInit();
    arm.rootGroup.position.set(0, 0, 0);
    scene.add(arm.rootGroup);

    // Animation loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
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
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      initializedRef.current = false;
    };
  }, [onInit]);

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
