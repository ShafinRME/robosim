/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/purity */
import { useState, useEffect, useRef, useCallback } from "react";
import { RobotConfig } from "@/types/robot";
import { EndEffectorPose } from "@/types/robot";
import { DynamicsResult } from "@/lib/dynamicsCalculator";
import {
  AngleRow,
  PoseRow,
  DynamicsRow,
  RecordingSession,
  buildAnglesCSV,
  buildPosesCSV,
  buildDynamicsCSV,
  downloadCSV,
  generateFilename,
} from "@/lib/dataExporter";

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_SAMPLES = 5000;
const SAMPLE_INTERVAL_MS = 100;

// ─── Hook Interface ───────────────────────────────────────────────────────────

export interface UseDataExportReturn {
  isRecording: boolean;
  sampleCount: number;
  maxSamples: number;
  toggleRecording: () => void;
  exportAngles: () => void;
  exportPoses: () => void;
  exportDynamics: () => void;
  clearSession: () => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useDataExport(
  config: RobotConfig,
  anglesDeg: number[],
  endEffectorPose: EndEffectorPose,
  dynamicsResult: DynamicsResult,
): UseDataExportReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [sampleCount, setSampleCount] = useState(0);

  // Session data in ref — mutable, no re-render per sample
  const sessionRef = useRef<RecordingSession>({
    robotName: config.name,
    startTime: performance.now(),
    angleRows: [],
    poseRows: [],
    dynamicsRows: [],
  });

  // Always-fresh refs
  const anglesRef = useRef(anglesDeg);
  const poseRef = useRef(endEffectorPose);
  const dynamicsRef = useRef(dynamicsResult);
  const recordingRef = useRef(isRecording);

  useEffect(() => {
    anglesRef.current = anglesDeg;
  }, [anglesDeg]);
  useEffect(() => {
    poseRef.current = endEffectorPose;
  }, [endEffectorPose]);
  useEffect(() => {
    dynamicsRef.current = dynamicsResult;
  }, [dynamicsResult]);
  useEffect(() => {
    recordingRef.current = isRecording;
  }, [isRecording]);

  // Reset on robot switch
  useEffect(() => {
    setIsRecording(false);
    setSampleCount(0);
    sessionRef.current = {
      robotName: config.name,
      startTime: performance.now(),
      angleRows: [],
      poseRows: [],
      dynamicsRows: [],
    };
  }, [config.id, config.name]);

  // ─── Recording loop ───────────────────────────────────────────────────────

  useEffect(() => {
    const interval = setInterval(() => {
      if (!recordingRef.current) return;

      const session = sessionRef.current;
      if (session.angleRows.length >= MAX_SAMPLES) {
        // Auto-stop at max samples
        setIsRecording(false);
        return;
      }

      const now = performance.now() - session.startTime;

      // Collect angle row
      session.angleRows.push({
        timestamp: now,
        angles: [...anglesRef.current],
      });

      // Collect pose row
      session.poseRows.push({
        timestamp: now,
        pose: { ...poseRef.current },
      });

      // Collect dynamics row
      const dynamics = dynamicsRef.current;
      session.dynamicsRows.push({
        timestamp: now,
        torques: dynamics.joints.map((j) => j.torque),
        velocities: dynamics.joints.map((j) => j.velocity),
        accelerations: dynamics.joints.map((j) => j.acceleration),
      });

      setSampleCount(session.angleRows.length);
    }, SAMPLE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, []);

  // ─── Controls ─────────────────────────────────────────────────────────────

  const toggleRecording = useCallback(() => {
    setIsRecording((prev) => {
      if (!prev) {
        // Starting — reset session
        sessionRef.current = {
          robotName: config.name,
          startTime: performance.now(),
          angleRows: [],
          poseRows: [],
          dynamicsRows: [],
        };
        setSampleCount(0);
      }
      return !prev;
    });
  }, [config.name]);

  const clearSession = useCallback(() => {
    setIsRecording(false);
    setSampleCount(0);
    sessionRef.current = {
      robotName: config.name,
      startTime: performance.now(),
      angleRows: [],
      poseRows: [],
      dynamicsRows: [],
    };
  }, [config.name]);

  // ─── Export functions ─────────────────────────────────────────────────────

  const exportAngles = useCallback(() => {
    const session = sessionRef.current;
    if (session.angleRows.length === 0) {
      alert("No data recorded yet. Press Record first.");
      return;
    }
    const jointNames = config.joints.map((j) => j.name);
    const csv = buildAnglesCSV(session.angleRows, jointNames);
    downloadCSV(csv, generateFilename(config.name, "angles"));
  }, [config.joints, config.name]);

  const exportPoses = useCallback(() => {
    const session = sessionRef.current;
    if (session.poseRows.length === 0) {
      alert("No data recorded yet. Press Record first.");
      return;
    }
    const csv = buildPosesCSV(session.poseRows);
    downloadCSV(csv, generateFilename(config.name, "poses"));
  }, [config.name]);

  const exportDynamics = useCallback(() => {
    const session = sessionRef.current;
    if (session.dynamicsRows.length === 0) {
      alert("No data recorded yet. Press Record first.");
      return;
    }
    const jointNames = config.joints.map((j) => j.name);
    const csv = buildDynamicsCSV(session.dynamicsRows, jointNames);
    downloadCSV(csv, generateFilename(config.name, "dynamics"));
  }, [config.joints, config.name]);

  return {
    isRecording,
    sampleCount,
    maxSamples: MAX_SAMPLES,
    toggleRecording,
    exportAngles,
    exportPoses,
    exportDynamics,
    clearSession,
  };
}
