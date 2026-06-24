"use client";

import { useState } from "react";
import { RobotInstance } from "@/lib/multiRobotManager";
import { RobotConfig } from "@/types/robot";
import * as THREE from "three";

// ─── Props ────────────────────────────────────────────────────────────────────

interface MultiRobotPanelProps {
  isMultiMode: boolean;
  instances: RobotInstance[];
  activeInstanceId: string | null;
  availableRobots: RobotConfig[];
  onToggleMultiMode: () => void;
  onAddRobot: (config: RobotConfig) => void;
  onRemoveRobot: (instanceId: string) => void;
  onSelectRobot: (instanceId: string) => void;
  onSetPosition: (instanceId: string, pos: THREE.Vector3) => void;
}

// ─── Position mini-editor ─────────────────────────────────────────────────────

function PositionEditor({
  pos,
  color,
  onChange,
}: {
  pos: THREE.Vector3;
  color: string;
  onChange: (pos: THREE.Vector3) => void;
}) {
  const [draft, setDraft] = useState({
    x: pos.x.toFixed(1),
    z: pos.z.toFixed(1),
  });

  const commit = (axis: "x" | "z", val: string) => {
    const n = parseFloat(val);
    if (isNaN(n)) {
      setDraft((d) => ({ ...d, [axis]: pos[axis].toFixed(1) }));
      return;
    }
    const clamped = Math.max(-5, Math.min(5, n));
    const newPos = pos.clone();
    newPos[axis] = clamped;
    onChange(newPos);
    setDraft((d) => ({ ...d, [axis]: clamped.toFixed(1) }));
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "rgba(255,255,255,0.05)",
    border: `1px solid ${color}33`,
    borderRadius: 4,
    color: "#ccc",
    fontSize: 10,
    fontFamily: "monospace",
    padding: "3px 5px",
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
      {(["x", "z"] as const).map((axis) => (
        <div key={axis} style={{ flex: 1 }}>
          <div style={{ fontSize: 8, color: "#555", marginBottom: 1 }}>
            {axis.toUpperCase()} offset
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
  );
}

// ─── Instance Card ────────────────────────────────────────────────────────────

function InstanceCard({
  instance,
  isActive,
  canRemove,
  onSelect,
  onRemove,
  onSetPosition,
}: {
  instance: RobotInstance;
  isActive: boolean;
  canRemove: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onSetPosition: (pos: THREE.Vector3) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      style={{
        borderRadius: 10,
        border: `1px solid ${isActive ? `${instance.color}55` : "rgba(255,255,255,0.07)"}`,
        background: isActive ? `${instance.color}0d` : "rgba(255,255,255,0.02)",
        marginBottom: 6,
        overflow: "hidden",
        transition: "all 0.2s ease",
      }}
    >
      {/* Card header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 10px",
          cursor: "pointer",
        }}
        onClick={onSelect}
      >
        {/* Color dot */}
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: instance.color,
            boxShadow: isActive ? `0 0 8px ${instance.color}` : "none",
            flexShrink: 0,
          }}
        />

        {/* Label */}
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: isActive ? 700 : 500,
              color: isActive ? "#fff" : "#888",
            }}
          >
            {instance.label}
          </div>
          <div style={{ fontSize: 9, color: "#444" }}>
            {instance.config.dof}-DOF ·{" "}
            {isActive ? (
              <span style={{ color: instance.color }}>ACTIVE</span>
            ) : (
              <span>ghost</span>
            )}
          </div>
        </div>

        {/* Expand toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          style={{
            background: "none",
            border: "none",
            color: "#555",
            cursor: "pointer",
            fontSize: 10,
            padding: "2px 4px",
          }}
        >
          {expanded ? "▲" : "▼"}
        </button>

        {/* Remove button */}
        {canRemove && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            style={{
              width: 18,
              height: 18,
              borderRadius: "50%",
              border: "1px solid rgba(239,68,68,0.3)",
              background: "rgba(239,68,68,0.1)",
              color: "#EF4444",
              fontSize: 10,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(239,68,68,0.3)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(239,68,68,0.1)";
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Expanded — position editor */}
      {expanded && (
        <div
          style={{
            padding: "0 10px 10px",
            borderTop: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <div style={{ fontSize: 9, color: "#555", marginTop: 8 }}>
            Scene position offset (meters)
          </div>
          <PositionEditor
            pos={instance.position}
            color={instance.color}
            onChange={onSetPosition}
          />
          <div style={{ fontSize: 8, color: "#333", marginTop: 4 }}>
            Y is fixed at ground level · X/Z: ±5m
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Add Robot Row ────────────────────────────────────────────────────────────

function AddRobotRow({
  availableRobots,
  canAdd,
  onAdd,
}: {
  availableRobots: RobotConfig[];
  canAdd: boolean;
  onAdd: (config: RobotConfig) => void;
}) {
  const [selectedId, setSelectedId] = useState(availableRobots[0]?.id ?? "");

  const selected = availableRobots.find((r) => r.id === selectedId);

  return (
    <div
      style={{
        display: "flex",
        gap: 6,
        marginTop: 10,
        padding: "8px 10px",
        borderRadius: 8,
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <select
        value={selectedId}
        onChange={(e) => setSelectedId(e.target.value)}
        style={{
          flex: 1,
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 6,
          color: "#ccc",
          fontSize: 10,
          padding: "4px 6px",
          outline: "none",
          cursor: "pointer",
        }}
      >
        {availableRobots.map((r) => (
          <option key={r.id} value={r.id} style={{ background: "#111" }}>
            {r.name} ({r.dof}-DOF)
          </option>
        ))}
      </select>

      <button
        onClick={() => {
          if (selected) onAdd(selected);
        }}
        disabled={!canAdd || !selected}
        style={{
          padding: "4px 12px",
          borderRadius: 6,
          border: "1px solid rgba(127,119,221,0.4)",
          background: canAdd
            ? "rgba(127,119,221,0.15)"
            : "rgba(255,255,255,0.03)",
          color: canAdd ? "#7F77DD" : "#444",
          fontSize: 10,
          fontWeight: 700,
          cursor: canAdd ? "pointer" : "not-allowed",
          whiteSpace: "nowrap",
        }}
      >
        + Add
      </button>
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function MultiRobotPanel({
  isMultiMode,
  instances,
  activeInstanceId,
  availableRobots,
  onToggleMultiMode,
  onAddRobot,
  onRemoveRobot,
  onSelectRobot,
  onSetPosition,
}: MultiRobotPanelProps) {
  const MAX_ROBOTS = 5;
  const canAdd = instances.length < MAX_ROBOTS;

  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* Description */}
      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.35)",
          lineHeight: 1.6,
          marginBottom: 14,
        }}
      >
        Place multiple robot arms in the scene simultaneously. One is active for
        control — others are frozen ghosts.
      </div>

      {/* Toggle */}
      <button
        onClick={onToggleMultiMode}
        style={{
          width: "100%",
          padding: "10px 0",
          borderRadius: 10,
          border: `1px solid ${isMultiMode ? "rgba(239,68,68,0.4)" : "rgba(127,119,221,0.4)"}`,
          background: isMultiMode
            ? "rgba(239,68,68,0.1)"
            : "rgba(127,119,221,0.12)",
          color: isMultiMode ? "#EF4444" : "#7F77DD",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          letterSpacing: 0.5,
          marginBottom: 14,
          transition: "all 0.2s ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.opacity = "0.8";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.opacity = "1";
        }}
      >
        {isMultiMode ? "⬛ Disable Multi-Robot" : "⬛ Enable Multi-Robot Mode"}
      </button>

      {/* Multi mode content */}
      {isMultiMode && (
        <>
          {/* Stats row */}
          <div
            style={{
              display: "flex",
              gap: 6,
              marginBottom: 12,
            }}
          >
            {[
              { label: "Robots", value: instances.length },
              { label: "Max", value: MAX_ROBOTS },
              { label: "Ghosts", value: Math.max(0, instances.length - 1) },
            ].map(({ label, value }) => (
              <div
                key={label}
                style={{
                  flex: 1,
                  padding: "6px 0",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#7F77DD",
                  }}
                >
                  {value}
                </div>
                <div style={{ fontSize: 9, color: "#555" }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Instance list */}
          <div
            style={{
              fontSize: 10,
              color: "#555",
              letterSpacing: 0.8,
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            Scene Robots
          </div>

          {instances.map((instance) => (
            <InstanceCard
              key={instance.instanceId}
              instance={instance}
              isActive={instance.instanceId === activeInstanceId}
              canRemove={instances.length > 1}
              onSelect={() => onSelectRobot(instance.instanceId)}
              onRemove={() => onRemoveRobot(instance.instanceId)}
              onSetPosition={(pos) => onSetPosition(instance.instanceId, pos)}
            />
          ))}

          {/* Add robot */}
          <div
            style={{
              fontSize: 10,
              color: "#555",
              letterSpacing: 0.8,
              textTransform: "uppercase",
              marginTop: 12,
              marginBottom: 4,
            }}
          >
            Add Robot
          </div>

          <AddRobotRow
            availableRobots={availableRobots}
            canAdd={canAdd}
            onAdd={onAddRobot}
          />

          {!canAdd && (
            <div
              style={{
                fontSize: 9,
                color: "#555",
                textAlign: "center",
                marginTop: 6,
              }}
            >
              Maximum {MAX_ROBOTS} robots reached
            </div>
          )}

          {/* Instructions */}
          <div
            style={{
              marginTop: 14,
              padding: "8px 10px",
              borderRadius: 8,
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.05)",
              fontSize: 9,
              color: "#444",
              lineHeight: 1.7,
            }}
          >
            Click a card to make it active for control
            <br />
            Ghost arms stay frozen at last position
            <br />
            Expand card ▼ to set X/Z scene offset
            <br />
            Disabling clears all instances
          </div>
        </>
      )}

      {/* Offline notice */}
      {!isMultiMode && (
        <div
          style={{
            padding: "12px",
            borderRadius: 8,
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.05)",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 20, marginBottom: 6 }}>🤖</div>
          <div style={{ fontSize: 10, color: "#555", lineHeight: 1.6 }}>
            Enable to place multiple robot arms
            <br />
            simultaneously in the 3D scene
          </div>
        </div>
      )}
    </div>
  );
}
