import { useState, useEffect, useRef, useCallback } from "react";
import { RobotConfig } from "@/types/robot";
import { DynamicsResult } from "@/lib/dynamicsCalculator";
import { GraphBufferSet, MetricType, GraphSample } from "@/lib/graphBuffer";

const BUFFER_CAPACITY = 200;

export interface UseGraphDataReturn {
  frameCount: number;
  isPaused: boolean;
  togglePause: () => void;
  clearBuffers: () => void;
  readMetric: (jointIndex: number, metric: MetricType) => GraphSample[];
  getRange: (metric: MetricType) => { min: number; max: number };
}

export function useGraphData(
  config: RobotConfig,
  dynamicsResult: DynamicsResult,
): UseGraphDataReturn {
  const [frameCount, setFrameCount] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Buffer lives in a ref — mutable, not tracked by React
  const bufferRef = useRef<GraphBufferSet>(
    new GraphBufferSet(config.joints.length, BUFFER_CAPACITY),
  );

  // Always-fresh refs
  const dynamicsRef = useRef(dynamicsResult);
  const isPausedRef = useRef(isPaused);

  useEffect(() => {
    dynamicsRef.current = dynamicsResult;
  }, [dynamicsResult]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // Reset buffer on robot switch
  useEffect(() => {
    bufferRef.current = new GraphBufferSet(
      config.joints.length,
      BUFFER_CAPACITY,
    );
    // Use setTimeout to avoid synchronous setState inside effect
    const t = setTimeout(() => setFrameCount(0), 0);
    return () => clearTimeout(t);
  }, [config.id, config.joints.length]);

  // Feed loop — 100ms
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPausedRef.current) return;

      const now = performance.now();
      const result = dynamicsRef.current;
      const buf = bufferRef.current;

      result.joints.forEach((joint, i) => {
        buf.write(i, "torque", joint.torque, now);
        buf.write(i, "velocity", joint.velocity, now);
        buf.write(i, "acceleration", joint.acceleration, now);
      });

      // Increment frameCount to signal canvas to redraw
      setFrameCount((f) => f + 1);
    }, 100);

    return () => clearInterval(interval);
  }, []);

  // ─── Exposed API ──────────────────────────────────────────────────────────

  const togglePause = useCallback(() => {
    setIsPaused((p) => !p);
  }, []);

  const clearBuffers = useCallback(() => {
    bufferRef.current.clear();
    setFrameCount(0);
  }, []);

  const readMetric = useCallback(
    (jointIndex: number, metric: MetricType): GraphSample[] => {
      return bufferRef.current.read(jointIndex, metric);
    },
    [],
  );

  const getRange = useCallback(
    (metric: MetricType): { min: number; max: number } => {
      return bufferRef.current.getRange(metric);
    },
    [],
  );

  return {
    frameCount,
    isPaused,
    togglePause,
    clearBuffers,
    readMetric,
    getRange,
  };
}
