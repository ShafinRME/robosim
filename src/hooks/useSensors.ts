/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useRef } from "react";
import { RobotConfig } from "@/types/robot";
import { DynamicsResult } from "@/lib/dynamicsCalculator";
import {
  SensorReadings,
  ProximitySensorConfig,
  DEFAULT_PROXIMITY_CONFIG,
  computeAllSensors,
} from "@/lib/sensorSimulator";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UseSensorsReturn {
  readings: SensorReadings | null;
  isActive: boolean;
  proximityConfig: ProximitySensorConfig;
  encoderBits: number;
  encoderNoise: number;
  updateRate: number;
  toggleSensors: () => void;
  setEncoderBits: (bits: number) => void;
  setEncoderNoise: (noise: number) => void;
  setUpdateRate: (hz: number) => void;
  setProximityRange: (range: number) => void;
  addProximityTarget: (target: {
    x: number;
    y: number;
    z: number;
    label: string;
  }) => void;
  removeProximityTarget: (index: number) => void;
  updateProximityTarget: (
    index: number,
    target: { x: number; y: number; z: number; label: string },
  ) => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSensors(
  config: RobotConfig,
  anglesDeg: number[],
  dynamicsResult: DynamicsResult,
): UseSensorsReturn {
  const [isActive, setIsActive] = useState(false);
  const [readings, setReadings] = useState<SensorReadings | null>(null);
  const [encoderBits, setEncoderBits] = useState(12);
  const [encoderNoise, setEncoderNoise] = useState(0.02);
  const [updateRate, setUpdateRate] = useState(20); // Hz
  const [proximityConfig, setProximityConfig] = useState<ProximitySensorConfig>(
    DEFAULT_PROXIMITY_CONFIG,
  );

  // Keep latest values in refs to avoid stale closures in interval
  const configRef = useRef(config);
  const anglesRef = useRef(anglesDeg);
  const dynamicsRef = useRef(dynamicsResult);
  const proximityRef = useRef(proximityConfig);
  const encoderBitsRef = useRef(encoderBits);
  const encoderNoiseRef = useRef(encoderNoise);

  useEffect(() => {
    configRef.current = config;
  }, [config]);
  useEffect(() => {
    anglesRef.current = anglesDeg;
  }, [anglesDeg]);
  useEffect(() => {
    dynamicsRef.current = dynamicsResult;
  }, [dynamicsResult]);
  useEffect(() => {
    proximityRef.current = proximityConfig;
  }, [proximityConfig]);
  useEffect(() => {
    encoderBitsRef.current = encoderBits;
  }, [encoderBits]);
  useEffect(() => {
    encoderNoiseRef.current = encoderNoise;
  }, [encoderNoise]);

  // ── Sensor update loop ────────────────────────────────────────

  useEffect(() => {
    if (!isActive) {
      setReadings(null);
      return;
    }

    const intervalMs = Math.max(50, 1000 / updateRate);

    const interval = setInterval(() => {
      const newReadings = computeAllSensors(
        configRef.current,
        anglesRef.current,
        dynamicsRef.current,
        proximityRef.current,
        encoderBitsRef.current,
        encoderNoiseRef.current,
      );
      setReadings(newReadings);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [isActive, updateRate]);

  // ── Controls ──────────────────────────────────────────────────

  const toggleSensors = useCallback(() => {
    setIsActive((v) => !v);
  }, []);

  const setProximityRange = useCallback((range: number) => {
    setProximityConfig((prev) => ({ ...prev, range }));
  }, []);

  const addProximityTarget = useCallback(
    (target: { x: number; y: number; z: number; label: string }) => {
      setProximityConfig((prev) => ({
        ...prev,
        targets: [...prev.targets, target],
      }));
    },
    [],
  );

  const removeProximityTarget = useCallback((index: number) => {
    setProximityConfig((prev) => ({
      ...prev,
      targets: prev.targets.filter((_, i) => i !== index),
    }));
  }, []);

  const updateProximityTarget = useCallback(
    (
      index: number,
      target: { x: number; y: number; z: number; label: string },
    ) => {
      setProximityConfig((prev) => ({
        ...prev,
        targets: prev.targets.map((t, i) => (i === index ? target : t)),
      }));
    },
    [],
  );

  return {
    readings,
    isActive,
    proximityConfig,
    encoderBits,
    encoderNoise,
    updateRate,
    toggleSensors,
    setEncoderBits,
    setEncoderNoise,
    setUpdateRate,
    setProximityRange,
    addProximityTarget,
    removeProximityTarget,
    updateProximityTarget,
  };
}
