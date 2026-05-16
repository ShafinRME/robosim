"use client";

import { UR5 } from "@/config/robots";
import { buildRobotArm, setJointAngles } from "@/lib/robotGeometry";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export default function SimulatorCanvas() {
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

    const arm = buildRobotArm(UR5);
    arm.rootGroup.position.set(0, 0, 0);
    arm.rootGroup.rotation.set(0, 0, 0);
    arm.rootGroup.scale.set(1, 1, 1);
    scene.add(arm.rootGroup);

    // Test pose — slight angles to show arm is not flat
    const testAngles = [0, 45, -90, -45, 90, 0];
    setJointAngles(arm, testAngles);

    // Animation loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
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
  }, []);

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
