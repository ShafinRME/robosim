"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function HeroCanvas() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const mount = mountRef.current;

    // ── Scene ───────────────────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0a0a, 0.06);

    const camera = new THREE.PerspectiveCamera(
      60,
      mount.clientWidth / mount.clientHeight,
      0.1,
      100,
    );
    camera.position.set(5, 3.5, 6);
    camera.lookAt(0, 1.5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0a0a0a, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    // ── Lights ──────────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x111133, 3));

    const purpleLight = new THREE.PointLight(0x7f77dd, 4, 10);
    purpleLight.position.set(-2, 4, 2);
    scene.add(purpleLight);

    const greenLight = new THREE.PointLight(0x1d9e75, 3, 8);
    greenLight.position.set(3, 2, -2);
    scene.add(greenLight);

    const blueLight = new THREE.PointLight(0x378add, 3, 8);
    blueLight.position.set(1, 5, 3);
    scene.add(blueLight);

    const orangeLight = new THREE.PointLight(0xd85a30, 2, 6);
    orangeLight.position.set(-3, 1, -3);
    scene.add(orangeLight);

    // ── Floor grid ──────────────────────────────────────────────────────────
    const grid = new THREE.GridHelper(20, 40, 0x7f77dd, 0x1a1a3a);
    grid.position.y = -0.5;
    (grid.material as THREE.Material).opacity = 0.35;
    (grid.material as THREE.Material).transparent = true;
    scene.add(grid);

    // Glowing floor plane (subtle)
    const floorGeo = new THREE.PlaneGeometry(20, 20);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0d0d1a,
      metalness: 0.8,
      roughness: 0.8,
      emissive: 0x7f77dd,
      emissiveIntensity: 0.02,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.51;
    floor.receiveShadow = true;
    scene.add(floor);

    // ── Robot base ──────────────────────────────────────────────────────────
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x16162a,
      metalness: 0.9,
      roughness: 0.15,
      emissive: 0x7f77dd,
      emissiveIntensity: 0.15,
    });
    const baseRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.5, 0.15, 32),
      baseMat,
    );
    baseRing.position.y = -0.425;
    scene.add(baseRing);

    const baseTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.45, 0.12, 32),
      baseMat,
    );
    baseTop.position.y = -0.29;
    scene.add(baseTop);

    // ── Robot arm materials ──────────────────────────────────────────────────
    const jointMat = new THREE.MeshStandardMaterial({
      color: 0x7f77dd,
      metalness: 0.95,
      roughness: 0.05,
      emissive: 0x7f77dd,
      emissiveIntensity: 0.4,
    });
    const linkMat = new THREE.MeshStandardMaterial({
      color: 0x1e1e36,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0x7f77dd,
      emissiveIntensity: 0.05,
    });
    const eeMat = new THREE.MeshStandardMaterial({
      color: 0x1d9e75,
      metalness: 0.9,
      roughness: 0.1,
      emissive: 0x1d9e75,
      emissiveIntensity: 0.6,
    });

    // ── Build hierarchical robot arm ─────────────────────────────────────────
    const makeJoint = (radius = 0.12) =>
      new THREE.Mesh(
        new THREE.SphereGeometry(radius, 20, 20),
        jointMat.clone(),
      );

    const makeLink = (length: number, r1 = 0.065, r2 = 0.075) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r1, r2, length, 14),
        linkMat.clone(),
      );
      mesh.position.y = length / 2;
      mesh.castShadow = true;
      return mesh;
    };

    // Joint groups
    const g1 = new THREE.Group(); // base Y-rotate
    const g2 = new THREE.Group(); // shoulder pitch
    const g3 = new THREE.Group(); // elbow pitch
    const g4 = new THREE.Group(); // forearm roll
    const g5 = new THREE.Group(); // wrist pitch
    const g6 = new THREE.Group(); // wrist roll

    scene.add(g1);
    g1.position.y = -0.2;

    g1.add(makeJoint(0.13));
    g1.add(g2);
    g2.position.y = 0.35;

    g2.add(makeJoint(0.12));
    g2.add(makeLink(0.95));
    g2.add(g3);
    g3.position.y = 0.95;

    g3.add(makeJoint(0.11));
    g3.add(makeLink(0.78));
    g3.add(g4);
    g4.position.y = 0.78;

    g4.add(makeJoint(0.09));
    g4.add(makeLink(0.28, 0.055, 0.06));
    g4.add(g5);
    g5.position.y = 0.28;

    g5.add(makeJoint(0.09));
    g5.add(makeLink(0.26, 0.05, 0.055));
    g5.add(g6);
    g6.position.y = 0.26;

    // End effector
    const eeBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.18, 12),
      eeMat,
    );
    eeBody.position.y = 0.09;
    g6.add(eeBody);

    // Gripper fingers
    const fingerMat = new THREE.MeshStandardMaterial({
      color: 0x1d9e75,
      emissive: 0x1d9e75,
      emissiveIntensity: 0.3,
      metalness: 0.8,
      roughness: 0.2,
    });
    [-0.06, 0.06].forEach((xOffset) => {
      const finger = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.12, 0.025),
        fingerMat,
      );
      finger.position.set(xOffset, 0.24, 0);
      g6.add(finger);
    });

    // Coordinate axes at end effector
    g6.add(
      new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 0.18, 0),
        0.22,
        0xef4444,
        0.06,
        0.04,
      ),
    );
    g6.add(
      new THREE.ArrowHelper(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0.18, 0),
        0.22,
        0x1d9e75,
        0.06,
        0.04,
      ),
    );
    g6.add(
      new THREE.ArrowHelper(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 0.18, 0),
        0.22,
        0x378add,
        0.06,
        0.04,
      ),
    );

    // ── Workspace particle cloud ─────────────────────────────────────────────
    const WS_COUNT = 4000;
    const wsPos = new Float32Array(WS_COUNT * 3);
    const wsCol = new Float32Array(WS_COUNT * 3);

    for (let i = 0; i < WS_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.75;
      const r = 1.0 + Math.random() * 1.6;
      wsPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      wsPos[i * 3 + 1] = r * Math.cos(phi) + 1.0;
      wsPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const t = r / 2.6;
      // purple → blue gradient
      wsCol[i * 3] = 0.5 - t * 0.15;
      wsCol[i * 3 + 1] = 0.47 + t * 0.08;
      wsCol[i * 3 + 2] = 0.87 + t * 0.1;
    }

    const wsGeo = new THREE.BufferGeometry();
    wsGeo.setAttribute("position", new THREE.BufferAttribute(wsPos, 3));
    wsGeo.setAttribute("color", new THREE.BufferAttribute(wsCol, 3));
    const wsMat = new THREE.PointsMaterial({
      size: 0.022,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wsParticles = new THREE.Points(wsGeo, wsMat);
    scene.add(wsParticles);

    // ── Floating ambient dust ────────────────────────────────────────────────
    const DUST_COUNT = 300;
    const dustPos = new Float32Array(DUST_COUNT * 3);
    const dustVel = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 12;
      dustPos[i * 3 + 1] = Math.random() * 7 - 1;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
      dustVel[i] = 0.002 + Math.random() * 0.004;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.035,
      color: 0x7f77dd,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    // ── IK target marker ────────────────────────────────────────────────────
    const targetMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 20, 20),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.0,
        metalness: 0.2,
        roughness: 0.1,
      }),
    );
    scene.add(targetMesh);

    // Orbit ring around target
    const orbitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.18, 40),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    targetMesh.add(orbitRing);

    // Secondary outer ring
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.24, 40),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    targetMesh.add(outerRing);

    // ── DH frame axes at joint 2 (visible mid-arm) ───────────────────────────
    g2.add(
      new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 0, 0),
        0.18,
        0xef4444,
        0.05,
        0.03,
      ),
    );
    g2.add(
      new THREE.ArrowHelper(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 0, 0),
        0.18,
        0x378add,
        0.05,
        0.03,
      ),
    );

    // ── Animation loop ───────────────────────────────────────────────────────
    let frameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Robot arm joint animation — smooth sinusoidal motion
      g1.rotation.y = Math.sin(t * 0.25) * 0.9;
      g2.rotation.z = Math.sin(t * 0.35 + 1.0) * 0.55 - 0.25;
      g3.rotation.z = Math.sin(t * 0.3 + 2.1) * 0.45 + 0.4;
      g4.rotation.y = Math.sin(t * 0.55 + 0.3) * 1.2;
      g5.rotation.z = Math.sin(t * 0.42 + 1.8) * 0.55;
      g6.rotation.y = t * 0.9;

      // IK target traces a smooth 3D lemniscate-like path
      const tx = Math.sin(t * 0.28) * 1.4;
      const ty = 1.8 + Math.sin(t * 0.41) * 0.6;
      const tz = Math.cos(t * 0.28) * 1.1 * Math.sin(t * 0.15);
      targetMesh.position.set(tx, ty, tz);

      // Pulse target + rings
      const pulse = 1 + Math.sin(t * 4) * 0.18;
      targetMesh.scale.setScalar(pulse);
      orbitRing.rotation.x = t * 1.8;
      orbitRing.rotation.z = t * 0.9;
      outerRing.rotation.x = -t * 1.2;
      outerRing.rotation.z = t * 1.5;

      // Rotate workspace cloud slowly
      wsParticles.rotation.y = t * 0.04;
      wsParticles.rotation.x = Math.sin(t * 0.05) * 0.05;

      // Float dust upward
      const dp = dustGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < DUST_COUNT; i++) {
        dp[i * 3 + 1] += dustVel[i];
        if (dp[i * 3 + 1] > 6) dp[i * 3 + 1] = -1;
      }
      dustGeo.attributes.position.needsUpdate = true;

      // Pulse lights
      purpleLight.intensity = 3.5 + Math.sin(t * 1.1) * 0.8;
      greenLight.intensity = 2.2 + Math.sin(t * 0.7 + 1.2) * 0.6;
      blueLight.intensity = 2.5 + Math.sin(t * 0.9 + 2.0) * 0.5;

      // Slow camera orbit
      const R = 6.5;
      const S = 0.07;
      camera.position.x = Math.sin(t * S) * R;
      camera.position.z = Math.cos(t * S) * R;
      camera.position.y = 3.5 + Math.sin(t * 0.04) * 0.6;
      camera.lookAt(0, 1.5, 0);

      renderer.render(scene, camera);
    };

    animate();

    // Resize handler
    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} style={{ width: "100%", height: "100%" }} />;
}
