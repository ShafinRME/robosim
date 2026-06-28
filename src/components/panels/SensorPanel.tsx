"use client";

import { useState } from "react";
import {
  SensorReadings,
  ProximitySensorConfig,
  EncoderReading,
} from "@/lib/sensorSimulator";

// ─── Props ────────────────────────────────────────────────────────────────────

interface SensorPanelProps {
  readings: SensorReadings | null;
  isActive: boolean;
  proximityConfig: ProximitySensorConfig;
  encoderBits: number;
  encoderNoise: number;
  updateRate: number;
  onToggle: () => void;
  onSetEncoderBits: (bits: number) => void;
  onSetEncoderNoise: (noise: number) => void;
  onSetUpdateRate: (hz: number) => void;
  onSetProximityRange: (range: number) => void;
  onUpdateProximityTarget: (
    index: number,
    target: { x: number; y: number; z: number; label: string },
  ) => void;
  onRemoveProximityTarget: (index: number) => void;
  onAddProximityTarget: (target: {
    x: number;
    y: number;
    z: number;
    label: string;
  }) => void;
}

// ─── Tab type ─────────────────────────────────────────────────────────────────

type Tab = "proximity" | "forcetorque" | "encoder";

// ─── Gauge Bar ────────────────────────────────────────────────────────────────

function GaugeBar({
  value,
  max,
  color,
  label,
  unit,
  warning,
}: {
  value: number;
  max: number;
  color: string;
  label: string;
  unit: string;
  warning?: boolean;
}) {
  const pct = Math.min(100, Math.abs(value / max) * 100);
  const barColor = warning ? "#EF4444" : color;

  return (
    <div style={{ marginBottom: 8 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 3,
        }}
      >
        <span style={{ fontSize: 9, color: "#666" }}>{label}</span>
        <span
          style={{
            fontSize: 9,
            fontFamily: "monospace",
            color: warning ? "#EF4444" : "#aaa",
            fontWeight: warning ? 700 : 400,
          }}
        >
          {value > 0 ? "+" : ""}
          {value.toFixed(3)} {unit}
        </span>
      </div>
      <div
        style={{
          height: 4,
          borderRadius: 4,
          background: "rgba(255,255,255,0.05)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            borderRadius: 4,
            background: barColor,
            transition: "width 0.1s ease",
            boxShadow: warning ? `0 0 6px ${barColor}` : "none",
          }}
        />
      </div>
    </div>
  );
}

// ─── Stat Value ───────────────────────────────────────────────────────────────

function StatValue({
  label,
  value,
  unit,
  color = "#ccc",
}: {
  label: string;
  value: string | number;
  unit?: string;
  color?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "4px 0",
        borderBottom: "1px solid rgba(255,255,255,0.03)",
      }}
    >
      <span style={{ fontSize: 9, color: "#555" }}>{label}</span>
      <span
        style={{
          fontSize: 10,
          fontFamily: "monospace",
          color,
          fontWeight: 600,
        }}
      >
        {value}
        {unit && <span style={{ color: "#444", fontSize: 9 }}> {unit}</span>}
      </span>
    </div>
  );
}

// ─── Proximity Target Editor ──────────────────────────────────────────────────

function TargetEditor({
  target,
  index,
  onUpdate,
  onRemove,
}: {
  target: { x: number; y: number; z: number; label: string };
  index: number;
  onUpdate: (
    index: number,
    updated: { x: number; y: number; z: number; label: string },
  ) => void;
  onRemove: (index: number) => void;
}) {
  const [draft, setDraft] = useState({
    x: target.x.toFixed(2),
    y: target.y.toFixed(2),
    z: target.z.toFixed(2),
  });

  const commit = (axis: "x" | "y" | "z", val: string) => {
    const n = parseFloat(val);
    if (!isNaN(n)) {
      onUpdate(index, { ...target, [axis]: n });
    } else {
      setDraft((d) => ({ ...d, [axis]: target[axis].toFixed(2) }));
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(251,191,36,0.2)",
    borderRadius: 4,
    color: "#ccc",
    fontSize: 9,
    fontFamily: "monospace",
    padding: "2px 4px",
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        padding: "6px 8px",
        borderRadius: 6,
        background: "rgba(251,191,36,0.04)",
        border: "1px solid rgba(251,191,36,0.15)",
        marginBottom: 5,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 5,
        }}
      >
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            color: "#FBBF24",
          }}
        >
          ● {target.label}
        </span>
        <button
          onClick={() => onRemove(index)}
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            border: "1px solid rgba(239,68,68,0.3)",
            background: "rgba(239,68,68,0.1)",
            color: "#EF4444",
            fontSize: 8,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ✕
        </button>
      </div>
      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 3 }}
      >
        {(["x", "y", "z"] as const).map((axis) => (
          <div key={axis}>
            <div style={{ fontSize: 8, color: "#555", marginBottom: 1 }}>
              {axis.toUpperCase()}
            </div>
            <input
              value={draft[axis]}
              onChange={(e) =>
                setDraft((d) => ({ ...d, [axis]: e.target.value }))
              }
              onBlur={() => commit(axis, draft[axis])}
              onKeyDown={(e) => {
                if (e.key === "Enter") commit(axis, draft[axis]);
              }}
              style={inputStyle}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Proximity Tab ────────────────────────────────────────────────────────────

function ProximityTab({
  readings,
  config,
  onSetRange,
  onUpdateTarget,
  onRemoveTarget,
  onAddTarget,
}: {
  readings: SensorReadings | null;
  config: ProximitySensorConfig;
  onSetRange: (r: number) => void;
  onUpdateTarget: (
    index: number,
    target: { x: number; y: number; z: number; label: string },
  ) => void;
  onRemoveTarget: (index: number) => void;
  onAddTarget: (target: {
    x: number;
    y: number;
    z: number;
    label: string;
  }) => void;
}) {
  const prox = readings?.proximity;

  return (
    <div>
      {/* Signal strength */}
      <div
        style={{
          padding: "10px 12px",
          borderRadius: 8,
          background: prox?.isDetecting
            ? "rgba(29,158,117,0.08)"
            : "rgba(255,255,255,0.03)",
          border: `1px solid ${prox?.isDetecting ? "rgba(29,158,117,0.3)" : "rgba(255,255,255,0.07)"}`,
          marginBottom: 12,
          textAlign: "center",
          transition: "all 0.3s ease",
        }}
      >
        <div style={{ fontSize: 24, marginBottom: 4 }}>
          {prox?.isDetecting ? "🟢" : "⭕"}
        </div>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: prox?.isDetecting ? "#1D9E75" : "#555",
          }}
        >
          {prox?.isDetecting
            ? `Detecting: ${prox.nearestTarget}`
            : "No Detection"}
        </div>
        {prox && (
          <div style={{ fontSize: 9, color: "#555", marginTop: 2 }}>
            Nearest: {prox.nearestDistance.toFixed(3)} m
          </div>
        )}
      </div>

      {/* Signal strength bar */}
      {prox && (
        <GaugeBar
          value={prox.signalStrength}
          max={1}
          color="#1D9E75"
          label="Signal Strength"
          unit=""
          warning={false}
        />
      )}

      {/* Distance to all targets */}
      {prox && prox.distanceToTargets.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div
            style={{
              fontSize: 9,
              color: "#555",
              letterSpacing: 0.8,
              textTransform: "uppercase",
              marginBottom: 6,
              marginTop: 10,
            }}
          >
            Target Distances
          </div>
          {prox.distanceToTargets.map((t) => (
            <StatValue
              key={t.label}
              label={t.label}
              value={t.distance.toFixed(3)}
              unit="m"
              color={t.distance <= config.range ? "#1D9E75" : "#555"}
            />
          ))}
        </div>
      )}

      {/* Target editors */}
      <div
        style={{
          fontSize: 9,
          color: "#555",
          letterSpacing: 0.8,
          textTransform: "uppercase",
          marginBottom: 6,
          marginTop: 10,
        }}
      >
        Targets (amber spheres in scene)
      </div>

      {config.targets.map((target, i) => (
        <TargetEditor
          key={i}
          target={target}
          index={i}
          onUpdate={onUpdateTarget}
          onRemove={onRemoveTarget}
        />
      ))}

      <button
        onClick={() =>
          onAddTarget({
            x: 0,
            y: 0,
            z: 0.5,
            label: `Target ${config.targets.length + 1}`,
          })
        }
        style={{
          width: "100%",
          padding: "5px 0",
          borderRadius: 6,
          border: "1px solid rgba(251,191,36,0.25)",
          background: "rgba(251,191,36,0.06)",
          color: "#FBBF24",
          fontSize: 9,
          fontWeight: 600,
          cursor: "pointer",
          marginBottom: 10,
        }}
      >
        + Add Target
      </button>

      {/* Range config */}
      <div
        style={{
          fontSize: 9,
          color: "#555",
          letterSpacing: 0.8,
          textTransform: "uppercase",
          marginBottom: 6,
          marginTop: 4,
        }}
      >
        Detection Range
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <input
          type="range"
          min={0.1}
          max={2.0}
          step={0.05}
          value={config.range}
          onChange={(e) => onSetRange(parseFloat(e.target.value))}
          style={{ flex: 1, accentColor: "#1D9E75" }}
        />
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#1D9E75",
            fontFamily: "monospace",
            minWidth: 45,
            textAlign: "right",
          }}
        >
          {config.range.toFixed(2)} m
        </span>
      </div>
    </div>
  );
}

// ─── Force Torque Tab ─────────────────────────────────────────────────────────

function ForceTorqueTab({ readings }: { readings: SensorReadings | null }) {
  const ft = readings?.forceTorque;
  const MAX_FORCE = 150;
  const MAX_TORQUE = 50;

  if (!ft) {
    return (
      <div
        style={{
          textAlign: "center",
          color: "#444",
          fontSize: 10,
          paddingTop: 20,
        }}
      >
        Activate sensors to read F/T data
      </div>
    );
  }

  return (
    <div>
      {/* Overload indicator */}
      {ft.isOverload && (
        <div
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            marginBottom: 10,
            fontSize: 10,
            fontWeight: 700,
            color: "#EF4444",
            textAlign: "center",
          }}
        >
          ⚠️ OVERLOAD — {ft.magnitude.toFixed(1)} N / {ft.maxLoad} N rated
        </div>
      )}

      {/* Force components */}
      <div
        style={{
          fontSize: 9,
          color: "#555",
          letterSpacing: 0.8,
          textTransform: "uppercase",
          marginBottom: 6,
        }}
      >
        Force (N)
      </div>
      <GaugeBar
        value={ft.fx}
        max={MAX_FORCE}
        color="#378ADD"
        label="Fx"
        unit="N"
        warning={ft.isOverload}
      />
      <GaugeBar
        value={ft.fy}
        max={MAX_FORCE}
        color="#7F77DD"
        label="Fy"
        unit="N"
        warning={ft.isOverload}
      />
      <GaugeBar
        value={ft.fz}
        max={MAX_FORCE}
        color="#1D9E75"
        label="Fz"
        unit="N"
        warning={ft.isOverload}
      />

      <StatValue
        label="Total Force"
        value={ft.magnitude.toFixed(3)}
        unit="N"
        color={ft.isOverload ? "#EF4444" : "#fff"}
      />

      {/* Torque components */}
      <div
        style={{
          fontSize: 9,
          color: "#555",
          letterSpacing: 0.8,
          textTransform: "uppercase",
          marginBottom: 6,
          marginTop: 12,
        }}
      >
        Torque (N·m)
      </div>
      <GaugeBar
        value={ft.tx}
        max={MAX_TORQUE}
        color="#D85A30"
        label="Tx"
        unit="N·m"
      />
      <GaugeBar
        value={ft.ty}
        max={MAX_TORQUE}
        color="#FBBF24"
        label="Ty"
        unit="N·m"
      />
      <GaugeBar
        value={ft.tz}
        max={MAX_TORQUE}
        color="#D4537E"
        label="Tz"
        unit="N·m"
      />

      <StatValue
        label="Total Torque"
        value={ft.torqueMagnitude.toFixed(3)}
        unit="N·m"
        color="#ccc"
      />
    </div>
  );
}

// ─── Encoder Tab ──────────────────────────────────────────────────────────────

function EncoderTab({
  readings,
  encoderBits,
  encoderNoise,
  onSetBits,
  onSetNoise,
}: {
  readings: SensorReadings | null;
  encoderBits: number;
  encoderNoise: number;
  onSetBits: (b: number) => void;
  onSetNoise: (n: number) => void;
}) {
  const encoders = readings?.encoders ?? [];

  return (
    <div>
      {/* Config */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 8,
          marginBottom: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 9, color: "#555", marginBottom: 4 }}>
            Resolution (bits)
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input
              type="range"
              min={8}
              max={20}
              value={encoderBits}
              onChange={(e) => onSetBits(parseInt(e.target.value))}
              style={{ flex: 1, accentColor: "#7F77DD" }}
            />
            <span
              style={{
                fontSize: 10,
                color: "#7F77DD",
                fontFamily: "monospace",
                fontWeight: 700,
                minWidth: 24,
              }}
            >
              {encoderBits}
            </span>
          </div>
          <div style={{ fontSize: 8, color: "#444" }}>
            {Math.pow(2, encoderBits).toLocaleString()} counts/rev
          </div>
        </div>

        <div>
          <div style={{ fontSize: 9, color: "#555", marginBottom: 4 }}>
            Noise (σ°)
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input
              type="range"
              min={0}
              max={0.5}
              step={0.01}
              value={encoderNoise}
              onChange={(e) => onSetNoise(parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: "#FBBF24" }}
            />
            <span
              style={{
                fontSize: 10,
                color: "#FBBF24",
                fontFamily: "monospace",
                fontWeight: 700,
                minWidth: 32,
              }}
            >
              {encoderNoise.toFixed(2)}°
            </span>
          </div>
        </div>
      </div>

      {/* Encoder readings */}
      {encoders.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            color: "#444",
            fontSize: 10,
            paddingTop: 10,
          }}
        >
          Activate sensors to read encoder data
        </div>
      ) : (
        <div
          style={{
            maxHeight: 280,
            overflowY: "auto",
            scrollbarWidth: "thin",
            scrollbarColor: "rgba(127,119,221,0.2) transparent",
          }}
        >
          {encoders.map((enc: EncoderReading) => (
            <div
              key={enc.jointIndex}
              style={{
                padding: "8px 10px",
                borderRadius: 8,
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.05)",
                marginBottom: 6,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 6,
                }}
              >
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: "#7F77DD",
                  }}
                >
                  J{enc.jointIndex + 1}
                </span>
                <span style={{ fontSize: 9, color: "#555" }}>
                  {enc.jointName}
                </span>
              </div>

              <StatValue
                label="Raw Counts"
                value={`${enc.rawCounts.toLocaleString()} / ${enc.maxCounts.toLocaleString()}`}
                color="#7F77DD"
              />
              <StatValue
                label="True Angle"
                value={enc.truAngleDeg.toFixed(3)}
                unit="°"
                color="#ccc"
              />
              <StatValue
                label="Reconstructed"
                value={enc.reconstructedAngleDeg.toFixed(3)}
                unit="°"
                color="#aaa"
              />
              <StatValue
                label="Error"
                value={enc.errorDeg.toFixed(4)}
                unit="°"
                color={Math.abs(enc.errorDeg) > 0.1 ? "#EF4444" : "#1D9E75"}
              />

              {/* Count bar */}
              <div style={{ marginTop: 6 }}>
                <div
                  style={{
                    height: 3,
                    borderRadius: 3,
                    background: "rgba(255,255,255,0.05)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${(enc.rawCounts / enc.maxCounts) * 100}%`,
                      borderRadius: 3,
                      background: "#7F77DD",
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function SensorPanel({
  readings,
  isActive,
  proximityConfig,
  encoderBits,
  encoderNoise,
  updateRate,
  onToggle,
  onSetEncoderBits,
  onSetEncoderNoise,
  onSetUpdateRate,
  onSetProximityRange,
  onUpdateProximityTarget,
  onRemoveProximityTarget,
  onAddProximityTarget,
}: SensorPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>("proximity");

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "proximity", label: "Proximity", icon: "📡" },
    { id: "forcetorque", label: "F/T", icon: "⚖️" },
    { id: "encoder", label: "Encoder", icon: "🔢" },
  ];

  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* Description */}
      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.35)",
          lineHeight: 1.6,
          marginBottom: 12,
        }}
      >
        Virtual sensors: proximity detection, force/torque estimation, and
        encoder simulation with noise.
      </div>

      {/* Activate toggle */}
      <button
        onClick={onToggle}
        style={{
          width: "100%",
          padding: "9px 0",
          borderRadius: 10,
          border: `1px solid ${isActive ? "rgba(239,68,68,0.4)" : "rgba(29,158,117,0.4)"}`,
          background: isActive
            ? "rgba(239,68,68,0.1)"
            : "rgba(29,158,117,0.12)",
          color: isActive ? "#EF4444" : "#1D9E75",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          letterSpacing: 0.5,
          marginBottom: 12,
          transition: "all 0.2s ease",
        }}
      >
        {isActive ? "⬛ Deactivate Sensors" : "▶ Activate Sensors"}
      </button>

      {/* Update rate */}
      {isActive && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 12,
            padding: "6px 10px",
            borderRadius: 8,
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <span style={{ fontSize: 9, color: "#555", whiteSpace: "nowrap" }}>
            Update Rate
          </span>
          <input
            type="range"
            min={1}
            max={50}
            value={updateRate}
            onChange={(e) => onSetUpdateRate(parseInt(e.target.value))}
            style={{ flex: 1, accentColor: "#1D9E75" }}
          />
          <span
            style={{
              fontSize: 10,
              color: "#1D9E75",
              fontFamily: "monospace",
              fontWeight: 700,
              minWidth: 40,
              textAlign: "right",
            }}
          >
            {updateRate} Hz
          </span>
        </div>
      )}

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: 4,
          marginBottom: 12,
          background: "rgba(255,255,255,0.03)",
          borderRadius: 8,
          padding: 3,
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              padding: "6px 0",
              borderRadius: 6,
              border: "none",
              background:
                activeTab === tab.id ? "rgba(127,119,221,0.2)" : "transparent",
              color: activeTab === tab.id ? "#7F77DD" : "#555",
              fontSize: 10,
              fontWeight: activeTab === tab.id ? 700 : 400,
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === "proximity" && (
          <ProximityTab
            readings={readings}
            config={proximityConfig}
            onSetRange={onSetProximityRange}
            onUpdateTarget={onUpdateProximityTarget}
            onRemoveTarget={onRemoveProximityTarget}
            onAddTarget={onAddProximityTarget}
          />
        )}
        {activeTab === "forcetorque" && <ForceTorqueTab readings={readings} />}
        {activeTab === "encoder" && (
          <EncoderTab
            readings={readings}
            encoderBits={encoderBits}
            encoderNoise={encoderNoise}
            onSetBits={onSetEncoderBits}
            onSetNoise={onSetEncoderNoise}
          />
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          marginTop: 14,
          paddingTop: 10,
          borderTop: "1px solid rgba(255,255,255,0.04)",
          fontSize: 9,
          color: "#444",
          lineHeight: 1.7,
          textAlign: "center",
        }}
      >
        Proximity: FK end-effector distance
        <br />
        F/T: estimated from joint torques via Jᵀ
        <br />
        Encoder: quadrature simulation + Box-Muller noise
      </div>
    </div>
  );
}
