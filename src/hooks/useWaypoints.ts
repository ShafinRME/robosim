import { useState, useCallback, useRef, useEffect } from "react";
import * as THREE from "three";
import { RobotConfig } from "@/types/robot";
import { solveIK } from "@/lib/ikSolver";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Waypoint {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface WaypointState {
  waypoints: Waypoint[];
  isRunning: boolean;
  currentIndex: number; // which waypoint is being executed (-1 = idle)
  totalProgress: number; // 0–1 overall progress
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useWaypoints(
  config: RobotConfig,
  currentAngles: number[],
  onUpdate: (newAngles: number[]) => void,
) {
  const [state, setState] = useState<WaypointState>({
    waypoints: [],
    isRunning: false,
    currentIndex: -1,
    totalProgress: 0,
  });

  const isRunningRef = useRef(false);
  const animFrameRef = useRef<number | null>(null);
  const currentAnglesRef = useRef<number[]>(currentAngles);

  // Keep anglesRef in sync — must be in useEffect, not render
  useEffect(() => {
    currentAnglesRef.current = currentAngles;
  }, [currentAngles]);

  // ── Add waypoint ────────────────────────────────────────────────────────────

  const addWaypoint = useCallback((x: number, y: number, z: number) => {
    const id = `wp_${Date.now()}`;
    const newWp: Waypoint = {
      id,
      label: `WP ${Date.now().toString().slice(-3)}`,
      x,
      y,
      z,
    };
    setState((prev) => ({
      ...prev,
      waypoints: [...prev.waypoints, newWp],
    }));
  }, []);

  // ── Remove waypoint ─────────────────────────────────────────────────────────

  const removeWaypoint = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      waypoints: prev.waypoints.filter((w) => w.id !== id),
    }));
  }, []);

  // ── Clear all ───────────────────────────────────────────────────────────────

  const clearWaypoints = useCallback(() => {
    setState((prev) => ({ ...prev, waypoints: [] }));
  }, []);

  // ── Stop execution ──────────────────────────────────────────────────────────

  const stopTrajectory = useCallback(() => {
    isRunningRef.current = false;
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setState((prev) => ({
      ...prev,
      isRunning: false,
      currentIndex: -1,
      totalProgress: 0,
    }));
  }, []);

  // ── Animate from startAngles → endAngles over FRAMES frames ─────────────────

  const animateToAngles = useCallback(
    (startAngles: number[], endAngles: number[], onComplete: () => void) => {
      const FRAMES = 50;
      let frame = 0;

      const step = () => {
        if (!isRunningRef.current) return;

        frame++;
        const t = Math.min(frame / FRAMES, 1);
        // Cubic ease in-out
        const ease = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

        const interpolated = startAngles.map(
          (a, i) => a + (endAngles[i] - a) * ease,
        );

        onUpdate(interpolated);
        currentAnglesRef.current = interpolated;

        if (frame < FRAMES && isRunningRef.current) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          onUpdate(endAngles);
          currentAnglesRef.current = [...endAngles];
          onComplete();
        }
      };

      animFrameRef.current = requestAnimationFrame(step);
    },
    [onUpdate],
  );

  // ── Run trajectory ──────────────────────────────────────────────────────────

  const runTrajectory = useCallback(() => {
    const { waypoints } = state;
    if (waypoints.length === 0) return;

    // Stop any previous run
    if (isRunningRef.current) {
      stopTrajectory();
      return;
    }

    isRunningRef.current = true;
    setState((prev) => ({
      ...prev,
      isRunning: true,
      currentIndex: 0,
      totalProgress: 0,
    }));

    let wpIndex = 0;

    const executeNext = () => {
      if (!isRunningRef.current) return;
      if (wpIndex >= waypoints.length) {
        // All done
        isRunningRef.current = false;
        setState((prev) => ({
          ...prev,
          isRunning: false,
          currentIndex: -1,
          totalProgress: 1,
        }));
        return;
      }

      const wp = waypoints[wpIndex];

      setState((prev) => ({
        ...prev,
        currentIndex: wpIndex,
        totalProgress: wpIndex / waypoints.length,
      }));

      // Solve IK for this waypoint
      const result = solveIK(
        {
          position: new THREE.Vector3(wp.x, wp.y, wp.z),
          rotation: new THREE.Euler(0, 0, 0),
        },
        currentAnglesRef.current,
        config,
      );

      const startAngles = [...currentAnglesRef.current];
      const endAngles = result.jointAngles;

      // Animate to solution
      animateToAngles(startAngles, endAngles, () => {
        wpIndex++;
        // Small pause between waypoints
        setTimeout(() => {
          if (isRunningRef.current) executeNext();
        }, 300);
      });
    };

    executeNext();
  }, [state, config, animateToAngles, stopTrajectory]);

  return {
    waypointState: state,
    addWaypoint,
    removeWaypoint,
    clearWaypoints,
    runTrajectory,
    stopTrajectory,
  };
}
