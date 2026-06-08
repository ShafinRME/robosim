import { EndEffectorPose } from "@/types/robot";

// ─── Row Types ────────────────────────────────────────────────────────────────

export interface AngleRow {
  timestamp: number;
  angles: number[]; // degrees, one per joint
}

export interface PoseRow {
  timestamp: number;
  pose: EndEffectorPose; // x, y, z, roll, pitch, yaw
}

export interface DynamicsRow {
  timestamp: number;
  torques: number[]; // Nm per joint
  velocities: number[]; // deg/s per joint
  accelerations: number[]; // deg/s² per joint
}

// ─── Recording Session ────────────────────────────────────────────────────────

export interface RecordingSession {
  robotName: string;
  startTime: number; // ms since epoch
  angleRows: AngleRow[];
  poseRows: PoseRow[];
  dynamicsRows: DynamicsRow[];
}

// ─── Timestamp Formatter ──────────────────────────────────────────────────────

export function formatTimestamp(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const millis = Math.floor(ms % 1000);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
}

// ─── CSV Builder ──────────────────────────────────────────────────────────────

function buildCSV(headers: string[], rows: string[][]): string {
  const headerLine = headers.join(",");
  const dataLines = rows.map((row) => row.join(","));
  return [headerLine, ...dataLines].join("\n");
}

// ─── Joint Angles CSV ─────────────────────────────────────────────────────────

export function buildAnglesCSV(rows: AngleRow[], jointNames: string[]): string {
  const headers = [
    "timestamp_ms",
    "time_formatted",
    ...jointNames.map((_, i) => `J${i + 1}_deg`),
  ];

  const dataRows = rows.map((row) => [
    row.timestamp.toFixed(1),
    formatTimestamp(row.timestamp),
    ...row.angles.map((a) => a.toFixed(4)),
  ]);

  return buildCSV(headers, dataRows);
}

// ─── End Effector Poses CSV ───────────────────────────────────────────────────

export function buildPosesCSV(rows: PoseRow[]): string {
  const headers = [
    "timestamp_ms",
    "time_formatted",
    "x_m",
    "y_m",
    "z_m",
    "roll_deg",
    "pitch_deg",
    "yaw_deg",
  ];

  const dataRows = rows.map((row) => [
    row.timestamp.toFixed(1),
    formatTimestamp(row.timestamp),
    row.pose.x.toFixed(6),
    row.pose.y.toFixed(6),
    row.pose.z.toFixed(6),
    row.pose.roll.toFixed(4),
    row.pose.pitch.toFixed(4),
    row.pose.yaw.toFixed(4),
  ]);

  return buildCSV(headers, dataRows);
}

// ─── Dynamics CSV ─────────────────────────────────────────────────────────────

export function buildDynamicsCSV(
  rows: DynamicsRow[],
  jointNames: string[],
): string {
  const n = jointNames.length;
  const headers = [
    "timestamp_ms",
    "time_formatted",
    ...Array.from({ length: n }, (_, i) => `J${i + 1}_torque_Nm`),
    ...Array.from({ length: n }, (_, i) => `J${i + 1}_velocity_degs`),
    ...Array.from({ length: n }, (_, i) => `J${i + 1}_accel_degs2`),
  ];

  const dataRows = rows.map((row) => [
    row.timestamp.toFixed(1),
    formatTimestamp(row.timestamp),
    ...row.torques.map((t) => t.toFixed(4)),
    ...row.velocities.map((v) => v.toFixed(4)),
    ...row.accelerations.map((a) => a.toFixed(4)),
  ]);

  return buildCSV(headers, dataRows);
}

// ─── File Downloader ──────────────────────────────────────────────────────────

export function downloadCSV(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Free memory
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ─── Filename Generator ───────────────────────────────────────────────────────

export function generateFilename(
  robotName: string,
  type: "angles" | "poses" | "dynamics",
): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10); // 2025-06-01
  const time = now.toTimeString().slice(0, 8).replace(/:/g, "-"); // 14-30-22
  const name = robotName.toLowerCase().replace(/\s+/g, "_");
  return `robosim_${name}_${type}_${date}_${time}.csv`;
}
