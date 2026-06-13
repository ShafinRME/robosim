/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect, useRef } from "react";
import { RobotConfig } from "@/types/robot";
import {
  computeOrientation,
  OrientationData,
} from "@/lib/orientationConverter";

// ─── Props ────────────────────────────────────────────────────────────────────

interface EulerQuaternionPanelProps {
  config: RobotConfig;
  anglesDeg: number[];
}

// ─── Default data ─────────────────────────────────────────────────────────────

const DEFAULT_DATA: OrientationData = {
  roll: 0,
  pitch: 0,
  yaw: 0,
  quaternion: { w: 1, x: 0, y: 0, z: 0 },
  rotationMatrix: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  axisAngle: { axis: [1, 0, 0], angleDeg: 0 },
  isGimbalLock: false,
  quaternionNorm: 1,
};

// ─── Section Header ───────────────────────────────────────────────────────────

function SectionHeader({
  label,
  subtitle,
  color = "#7F77DD",
}: {
  label: string;
  subtitle?: string;
  color?: string;
}) {
  return (
    <div style={{ marginBottom: 8, marginTop: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div
          style={{
            width: 3,
            height: 12,
            background: color,
            borderRadius: 2,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#999",
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          {label}
        </span>
      </div>
      {subtitle && (
        <div
          style={{ fontSize: 9, color: "#555", marginTop: 2, marginLeft: 9 }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
}

// ─── Value Row ────────────────────────────────────────────────────────────────

function ValueRow({
  label,
  value,
  unit,
  color,
  barPct,
}: {
  label: string;
  value: string;
  unit: string;
  color: string;
  barPct?: number;
}) {
  return (
    <div style={{ marginBottom: 6 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 2,
        }}
      >
        <span
          style={{ fontSize: 10, color: "#777", fontWeight: 600, width: 40 }}
        >
          {label}
        </span>
        <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
          <span
            style={{
              fontSize: 12,
              color: "#fff",
              fontFamily: "monospace",
              fontWeight: 600,
            }}
          >
            {value}
          </span>
          <span style={{ fontSize: 9, color: "#555" }}>{unit}</span>
        </div>
      </div>
      {barPct !== undefined && (
        <div
          style={{
            background: "rgba(255,255,255,0.05)",
            borderRadius: 3,
            height: 3,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${Math.min(100, Math.abs(barPct))}%`,
              height: "100%",
              background: color,
              borderRadius: 3,
              marginLeft: barPct < 0 ? `${100 - Math.abs(barPct)}%` : 0,
              transition: "width 0.15s ease",
            }}
          />
        </div>
      )}
    </div>
  );
}

// ─── Quaternion Component ─────────────────────────────────────────────────────

function QuatComponent({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const isPositive = value >= 0;
  const absVal = Math.abs(value);
  const alpha = 0.1 + absVal * 0.4;

  return (
    <div
      style={{
        flex: 1,
        background: `rgba(${isPositive ? "59,130,246" : "239,68,68"},${alpha.toFixed(2)})`,
        border: `1px solid rgba(${isPositive ? "59,130,246" : "239,68,68"},${(alpha * 1.5).toFixed(2)})`,
        borderRadius: 8,
        padding: "6px 4px",
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 9, color: "#666", marginBottom: 2 }}>{label}</div>
      <div
        style={{
          fontSize: 11,
          color: "#fff",
          fontFamily: "monospace",
          fontWeight: 600,
        }}
      >
        {value >= 0 ? "+" : ""}
        {value.toFixed(3)}
      </div>
    </div>
  );
}

// ─── Rotation Matrix Cell ─────────────────────────────────────────────────────

function RotMatCell({ value, maxVal }: { value: number; maxVal: number }) {
  const normalized = maxVal > 1e-6 ? Math.abs(value) / maxVal : 0;
  const isPositive = value >= 0;
  const baseColor = isPositive ? "59,130,246" : "239,68,68";
  const alpha = 0.06 + normalized * 0.3;
  const textOpacity = 0.3 + normalized * 0.7;

  return (
    <div
      style={{
        padding: "4px 2px",
        borderRadius: 4,
        background: `rgba(${baseColor},${alpha.toFixed(2)})`,
        border: `1px solid rgba(${baseColor},${(alpha * 1.5).toFixed(2)})`,
        textAlign: "center",
        fontFamily: "monospace",
        fontSize: 9,
        color: `rgba(255,255,255,${textOpacity.toFixed(2)})`,
        transition: "all 0.15s ease",
      }}
    >
      {value >= 0 ? "+" : ""}
      {value.toFixed(2)}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function EulerQuaternionPanel({
  config,
  anglesDeg,
}: EulerQuaternionPanelProps) {
  const [data, setData] = useState<OrientationData>(DEFAULT_DATA);
  const anglesRef = useRef(anglesDeg);
  const configRef = useRef(config);

  useEffect(() => {
    anglesRef.current = anglesDeg;
  }, [anglesDeg]);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  // Reset on robot switch
  useEffect(() => {
    setData(DEFAULT_DATA);
  }, [config.id]);

  // Live update — 100ms
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const result = computeOrientation(configRef.current, anglesRef.current);
        setData(result);
      } catch {
        // silently ignore
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const maxRotVal = Math.max(...data.rotationMatrix.flat().map(Math.abs), 1e-6);

  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* ── Gimbal Lock Warning ── */}
      {data.isGimbalLock && (
        <div
          style={{
            background: "rgba(251,191,36,0.12)",
            border: "1px solid rgba(251,191,36,0.4)",
            borderRadius: 8,
            padding: "6px 10px",
            marginBottom: 12,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ fontSize: 14 }}>⚠️</span>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#FBBF24" }}>
              Gimbal Lock Detected
            </div>
            <div style={{ fontSize: 9, color: "#888", marginTop: 1 }}>
              Pitch ≈ ±90° — Euler angles are degenerate
            </div>
          </div>
        </div>
      )}

      {/* ── Euler Angles ── */}
      <SectionHeader
        label="Euler Angles"
        subtitle="ZYX convention (extrinsic)"
        color="#D85A30"
      />
      <div
        style={{
          background: "rgba(255,255,255,0.03)",
          borderRadius: 10,
          padding: "10px 12px",
          marginBottom: 14,
        }}
      >
        <ValueRow
          label="Roll"
          value={data.roll.toFixed(2)}
          unit="°"
          color="#EF4444"
          barPct={(data.roll / 180) * 100}
        />
        <ValueRow
          label="Pitch"
          value={data.pitch.toFixed(2)}
          unit="°"
          color="#22C55E"
          barPct={(data.pitch / 90) * 100}
        />
        <ValueRow
          label="Yaw"
          value={data.yaw.toFixed(2)}
          unit="°"
          color="#3B82F6"
          barPct={(data.yaw / 180) * 100}
        />
      </div>

      {/* ── Quaternion ── */}
      <SectionHeader
        label="Quaternion"
        subtitle={`q = w + xi + yj + zk   |q| = ${data.quaternionNorm.toFixed(4)}`}
        color="#7F77DD"
      />
      <div style={{ display: "flex", gap: 4, marginBottom: 14 }}>
        <QuatComponent label="w" value={data.quaternion.w} color="#7F77DD" />
        <QuatComponent label="x" value={data.quaternion.x} color="#EF4444" />
        <QuatComponent label="y" value={data.quaternion.y} color="#22C55E" />
        <QuatComponent label="z" value={data.quaternion.z} color="#3B82F6" />
      </div>

      {/* ── Axis-Angle ── */}
      <SectionHeader
        label="Axis-Angle"
        subtitle="n̂ = unit axis, θ = rotation angle"
        color="#1D9E75"
      />
      <div
        style={{
          background: "rgba(255,255,255,0.03)",
          borderRadius: 10,
          padding: "10px 12px",
          marginBottom: 14,
        }}
      >
        <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
          {["nx", "ny", "nz"].map((label, i) => (
            <div key={label} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: 9, color: "#555", marginBottom: 2 }}>
                {label}
              </div>
              <div
                style={{ fontSize: 11, color: "#ccc", fontFamily: "monospace" }}
              >
                {data.axisAngle.axis[i].toFixed(3)}
              </div>
            </div>
          ))}
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 9, color: "#555", marginBottom: 2 }}>θ</div>
            <div
              style={{
                fontSize: 11,
                color: "#1D9E75",
                fontFamily: "monospace",
                fontWeight: 700,
              }}
            >
              {data.axisAngle.angleDeg.toFixed(1)}°
            </div>
          </div>
        </div>
      </div>

      {/* ── Rotation Matrix ── */}
      <SectionHeader
        label="Rotation Matrix"
        subtitle="R ∈ SO(3), det(R) = 1"
        color="#378ADD"
      />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 3,
          marginBottom: 6,
        }}
      >
        {data.rotationMatrix.map((row, r) =>
          row.map((val, c) => (
            <RotMatCell key={`${r}-${c}`} value={val} maxVal={maxRotVal} />
          )),
        )}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 4,
        }}
      >
        {["r00 r01 r02", "r10 r11 r12", "r20 r21 r22"].map((labels, r) => (
          <div key={r} style={{ display: "flex", gap: 3 }}>
            {labels.split(" ").map((l) => (
              <div
                key={l}
                style={{
                  fontSize: 7,
                  color: "#333",
                  textAlign: "center",
                  width: 28,
                }}
              >
                {l}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
