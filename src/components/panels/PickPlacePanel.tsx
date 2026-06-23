/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import {
  SequencerState,
  SequenceStep,
  PickPlaceConfig,
  PickPlaceTarget,
  ObjectState,
} from "@/lib/pickPlaceSequencer";

// ─── Props ────────────────────────────────────────────────────────────────────

interface PickPlacePanelProps {
  config: PickPlaceConfig;
  sequencerState: SequencerState;
  currentStep: SequenceStep | null;
  objectState: ObjectState;
  isPaused: boolean;
  robotId: string;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  onSetPickPos: (pos: PickPlaceTarget) => void;
  onSetPlacePos: (pos: PickPlaceTarget) => void;
}

// ─── Step indicator ───────────────────────────────────────────────────────────

const STEP_ICONS: Record<string, string> = {
  approach_pick: "🎯",
  descend_pick: "⬇",
  grip: "✊",
  lift_pick: "⬆",
  approach_place: "🎯",
  descend_place: "⬇",
  release: "✋",
  lift_place: "⬆",
};

function StepRow({
  step,
  index,
  isActive,
  isComplete,
}: {
  step: { id: string; label: string; description: string };
  index: number;
  isActive: boolean;
  isComplete: boolean;
}) {
  const icon = STEP_ICONS[step.id] ?? "●";
  const color = isActive
    ? "#FBBF24"
    : isComplete
      ? "#1D9E75"
      : "rgba(255,255,255,0.15)";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "5px 8px",
        borderRadius: 6,
        background: isActive
          ? "rgba(251,191,36,0.08)"
          : isComplete
            ? "rgba(29,158,117,0.05)"
            : "transparent",
        border: `1px solid ${isActive ? "rgba(251,191,36,0.25)" : "transparent"}`,
        marginBottom: 3,
        transition: "all 0.2s ease",
      }}
    >
      {/* Step number */}
      <div
        style={{
          width: 18,
          height: 18,
          borderRadius: "50%",
          background: isComplete
            ? "#1D9E75"
            : isActive
              ? "#FBBF24"
              : "rgba(255,255,255,0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 9,
          fontWeight: 800,
          color: isComplete || isActive ? "#000" : "#555",
          flexShrink: 0,
        }}
      >
        {isComplete ? "✓" : index + 1}
      </div>

      {/* Icon */}
      <span style={{ fontSize: 12, flexShrink: 0 }}>{icon}</span>

      {/* Label */}
      <div style={{ flex: 1 }}>
        <div
          style={{
            fontSize: 10,
            fontWeight: isActive ? 700 : 500,
            color: isActive ? "#FBBF24" : isComplete ? "#1D9E75" : "#666",
          }}
        >
          {step.label}
        </div>
        {isActive && (
          <div style={{ fontSize: 9, color: "rgba(251,191,36,0.6)" }}>
            {step.description}
          </div>
        )}
      </div>

      {/* Active pulse */}
      {isActive && (
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#FBBF24",
            boxShadow: "0 0 6px #FBBF24",
            flexShrink: 0,
            animation: "pulse 1s infinite",
          }}
        />
      )}
    </div>
  );
}

// ─── Position editor ──────────────────────────────────────────────────────────

// ─── Valid ranges per robot ───────────────────────────────────────────────────
type AxisRanges = Record<"x" | "y" | "z", { min: number; max: number }>;

function getAxisRanges(robotId: string): AxisRanges {
  if (robotId === "scara")
    return {
      x: { min: -1.5, max: 1.5 },
      y: { min: -1.5, max: 1.5 },
      z: { min: 0.0, max: 0.8 },
    };
  if (robotId === "planar3dof")
    return {
      x: { min: -2.0, max: 2.0 },
      y: { min: -2.0, max: 2.0 },
      z: { min: 0.0, max: 0.0 }, // planar — z fixed at 0
    };
  // UR5 and URDF robots
  return {
    x: { min: -3.0, max: 3.0 },
    y: { min: -3.0, max: 3.0 },
    z: { min: -0.5, max: 3.0 },
  };
}

function PosEditor({
  label,
  color,
  pos,
  onChange,
  disabled,
  robotId,
}: {
  label: string;
  color: string;
  pos: PickPlaceTarget;
  onChange: (pos: PickPlaceTarget) => void;
  disabled: boolean;
  robotId: string;
}) {
  const AXIS_RANGE = getAxisRanges(robotId);
  const [draft, setDraft] = useState({
    x: pos.x.toFixed(2),
    y: pos.y.toFixed(2),
    z: pos.z.toFixed(2),
  });
  const [focused, setFocused] = useState<"x" | "y" | "z" | null>(null);
  const [errors, setErrors] = useState<
    Partial<Record<"x" | "y" | "z", string>>
  >({});

  useEffect(() => {
    if (!focused) {
      setDraft({
        x: pos.x.toFixed(2),
        y: pos.y.toFixed(2),
        z: pos.z.toFixed(2),
      });
      setErrors({});
    }
  }, [pos, focused]);

  const commit = (axis: "x" | "y" | "z", val: string) => {
    const trimmed = val.trim();
    const n = parseFloat(trimmed);
    const range = AXIS_RANGE[axis];

    if (trimmed === "" || trimmed === "-" || isNaN(n)) {
      // Invalid — revert to last good value
      setErrors((e) => ({ ...e, [axis]: "Invalid number" }));
      setDraft((d) => ({ ...d, [axis]: pos[axis].toFixed(2) }));
      setFocused(null);
      setTimeout(() => setErrors((e) => ({ ...e, [axis]: undefined })), 2000);
      return;
    }

    if (n < range.min || n > range.max) {
      // Out of range — revert and show error
      setErrors((e) => ({
        ...e,
        [axis]: `Range: ${range.min} to ${range.max}`,
      }));
      setDraft((d) => ({ ...d, [axis]: pos[axis].toFixed(2) }));
      setFocused(null);
      setTimeout(() => setErrors((e) => ({ ...e, [axis]: undefined })), 2500);
      return;
    }

    setErrors((e) => ({ ...e, [axis]: undefined }));
    onChange({ ...pos, [axis]: n });
    setFocused(null);
  };

  const inputStyle = (
    isFocused: boolean,
    hasError: boolean,
  ): React.CSSProperties => ({
    width: "100%",
    background: hasError ? "rgba(239,68,68,0.08)" : "rgba(255,255,255,0.05)",
    border: `1px solid ${
      hasError
        ? "rgba(239,68,68,0.6)"
        : isFocused
          ? `${color}55`
          : "rgba(255,255,255,0.08)"
    }`,
    borderRadius: 6,
    color: hasError ? "#EF4444" : "#fff",
    fontSize: 11,
    fontFamily: "monospace",
    padding: "4px 6px",
    outline: "none",
    boxSizing: "border-box",
    opacity: disabled ? 0.4 : 1,
    transition: "all 0.15s ease",
  });

  return (
    <div
      style={{
        padding: "8px 10px",
        borderRadius: 8,
        background: "rgba(255,255,255,0.02)",
        border: `1px solid ${color}22`,
        marginBottom: 8,
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          color,
          marginBottom: 6,
          letterSpacing: 0.5,
        }}
      >
        {label}
      </div>
      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}
      >
        {(["x", "y", "z"] as const).map((axis) => (
          <div key={axis}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 2,
              }}
            >
              <span style={{ fontSize: 9, color: "#555" }}>
                {axis.toUpperCase()}
              </span>
              <span style={{ fontSize: 8, color: "#444" }}>
                {AXIS_RANGE[axis].min}~{AXIS_RANGE[axis].max}
              </span>
            </div>
            <input
              disabled={disabled || (robotId === "planar3dof" && axis === "z")}
              value={
                robotId === "planar3dof" && axis === "z" ? "0.00" : draft[axis]
              }
              onChange={(e) =>
                setDraft((d) => ({ ...d, [axis]: e.target.value }))
              }
              onFocus={() => setFocused(axis)}
              onBlur={() => commit(axis, draft[axis])}
              onKeyDown={(e) => {
                if (e.key === "Enter") commit(axis, draft[axis]);
              }}
              style={inputStyle(focused === axis, !!errors[axis])}
            />
            {errors[axis] && (
              <div
                style={{
                  fontSize: 8,
                  color: "#EF4444",
                  marginTop: 2,
                  lineHeight: 1.3,
                }}
              >
                ⚠ {errors[axis]}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Object state badge ───────────────────────────────────────────────────────

function ObjectBadge({ state }: { state: ObjectState }) {
  const map = {
    at_pick: {
      label: "At Pick",
      color: "#FBBF24",
      bg: "rgba(251,191,36,0.12)",
    },
    held: { label: "Held", color: "#1D9E75", bg: "rgba(29,158,117,0.12)" },
    at_place: {
      label: "Placed",
      color: "#7F77DD",
      bg: "rgba(127,119,221,0.12)",
    },
  };
  const { label, color, bg } = map[state];

  return (
    <span
      style={{
        fontSize: 9,
        fontWeight: 700,
        color,
        background: bg,
        border: `1px solid ${color}44`,
        borderRadius: 4,
        padding: "2px 7px",
        letterSpacing: 0.5,
      }}
    >
      {label}
    </span>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

const ALL_STEPS = [
  {
    id: "approach_pick",
    label: "Approach Pick",
    description: "Moving above pick position",
  },
  {
    id: "descend_pick",
    label: "Descend to Pick",
    description: "Descending to grasp object",
  },
  { id: "grip", label: "Grip Object", description: "Closing gripper" },
  {
    id: "lift_pick",
    label: "Lift Object",
    description: "Lifting object clear",
  },
  {
    id: "approach_place",
    label: "Approach Place",
    description: "Moving above place position",
  },
  {
    id: "descend_place",
    label: "Descend to Place",
    description: "Descending to place position",
  },
  { id: "release", label: "Release Object", description: "Opening gripper" },
  {
    id: "lift_place",
    label: "Lift Clear",
    description: "Retreating from place",
  },
];

export default function PickPlacePanel({
  config,
  sequencerState,
  currentStep,
  objectState,
  isPaused,
  robotId,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
  onSetPickPos,
  onSetPlacePos,
}: PickPlacePanelProps) {
  const { isRunning, currentStepIndex, completedSteps } = sequencerState;
  const isDone = sequencerState.currentStepId === "done";

  const progress = isDone
    ? 100
    : isRunning
      ? Math.round((completedSteps.length / ALL_STEPS.length) * 100)
      : 0;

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
        Automated 8-step pick and place sequence. Set positions, press Run.
      </div>

      {/* Robot limitation warning */}
      {(robotId === "scara" || robotId === "planar3dof") && (
        <div
          style={{
            padding: "8px 10px",
            borderRadius: 8,
            background: "rgba(251,191,36,0.06)",
            border: "1px solid rgba(251,191,36,0.2)",
            marginBottom: 10,
            display: "flex",
            gap: 8,
            alignItems: "flex-start",
          }}
        >
          <span style={{ fontSize: 14, flexShrink: 0 }}>⚠️</span>
          <div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: "#FBBF24",
                marginBottom: 2,
              }}
            >
              {robotId === "scara" ? "SCARA" : "3-DOF Planar"} — Limited IK
            </div>
            <div
              style={{
                fontSize: 9,
                color: "rgba(251,191,36,0.6)",
                lineHeight: 1.5,
              }}
            >
              {robotId === "scara"
                ? "SCARA has constrained orientation. Keep Z between 0–0.8m. X/Y within ±1.5m reach."
                : "3-DOF Planar moves in XY plane only. Set Z = 0.0 for both positions."}
            </div>
          </div>
        </div>
      )}

      {/* Object state */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          borderRadius: 8,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
          marginBottom: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 16 }}>📦</span>
          <span style={{ fontSize: 10, color: "#777" }}>Object</span>
        </div>
        <ObjectBadge state={objectState} />
      </div>

      {/* Progress bar */}
      {(isRunning || isDone) && (
        <div style={{ marginBottom: 12 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 4,
            }}
          >
            <span style={{ fontSize: 9, color: "#555" }}>Progress</span>
            <span style={{ fontSize: 9, color: "#FBBF24", fontWeight: 700 }}>
              {progress}%
            </span>
          </div>
          <div
            style={{
              height: 4,
              borderRadius: 4,
              background: "rgba(255,255,255,0.06)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                borderRadius: 4,
                background: isDone ? "#1D9E75" : "#FBBF24",
                transition: "width 0.3s ease",
              }}
            />
          </div>
        </div>
      )}

      {/* Control buttons */}
      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        {!isRunning && !isPaused ? (
          // Not started or stopped — show Run
          <button
            onClick={onStart}
            style={{
              flex: 1,
              padding: "9px 0",
              borderRadius: 8,
              border: "1px solid rgba(29,158,117,0.5)",
              background: "rgba(29,158,117,0.15)",
              color: "#1D9E75",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              letterSpacing: 0.5,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(29,158,117,0.25)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(29,158,117,0.15)";
            }}
          >
            ▶ Run Sequence
          </button>
        ) : isPaused ? (
          // Paused — show Resume
          <button
            onClick={onResume}
            style={{
              flex: 1,
              padding: "9px 0",
              borderRadius: 8,
              border: "1px solid rgba(251,191,36,0.5)",
              background: "rgba(251,191,36,0.15)",
              color: "#FBBF24",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              letterSpacing: 0.5,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(251,191,36,0.25)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(251,191,36,0.15)";
            }}
          >
            ▶ Resume
          </button>
        ) : (
          // Running — show Pause
          <button
            onClick={onPause}
            style={{
              flex: 1,
              padding: "9px 0",
              borderRadius: 8,
              border: "1px solid rgba(251,191,36,0.5)",
              background: "rgba(251,191,36,0.15)",
              color: "#FBBF24",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              letterSpacing: 0.5,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(251,191,36,0.25)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(251,191,36,0.15)";
            }}
          >
            ⏸ Pause
          </button>
        )}

        {/* Stop button — only when running or paused */}
        {(isRunning || isPaused) && (
          <button
            onClick={onStop}
            style={{
              padding: "9px 14px",
              borderRadius: 8,
              border: "1px solid rgba(239,68,68,0.4)",
              background: "rgba(239,68,68,0.1)",
              color: "#EF4444",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ■ Stop
          </button>
        )}

        <button
          onClick={onReset}
          disabled={isRunning && !isPaused}
          style={{
            padding: "9px 14px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.04)",
            color: isRunning && !isPaused ? "#333" : "#777",
            fontSize: 11,
            fontWeight: 600,
            cursor: isRunning && !isPaused ? "not-allowed" : "pointer",
          }}
        >
          ↺ Reset
        </button>
      </div>

      {/* Step list */}
      <div
        style={{
          fontSize: 10,
          color: "#555",
          letterSpacing: 0.8,
          textTransform: "uppercase",
          marginBottom: 6,
        }}
      >
        Sequence Steps
      </div>

      <div style={{ marginBottom: 14 }}>
        {ALL_STEPS.map((step, i) => (
          <StepRow
            key={step.id}
            step={step}
            index={i}
            isActive={currentStep?.id === step.id}
            isComplete={completedSteps.includes(step.id as any)}
          />
        ))}
      </div>

      {/* Done message */}
      {isDone && (
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 8,
            background: "rgba(29,158,117,0.1)",
            border: "1px solid rgba(29,158,117,0.3)",
            textAlign: "center",
            marginBottom: 14,
          }}
        >
          <div style={{ fontSize: 18, marginBottom: 4 }}>✅</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#1D9E75" }}>
            Pick and Place Complete
          </div>
          <div style={{ fontSize: 9, color: "#555", marginTop: 2 }}>
            Object successfully transported
          </div>
        </div>
      )}

      {/* Divider */}
      <div
        style={{
          height: 1,
          background: "rgba(255,255,255,0.05)",
          margin: "4px 0 12px",
        }}
      />

      {/* Position editors */}
      <div
        style={{
          fontSize: 10,
          color: "#555",
          letterSpacing: 0.8,
          textTransform: "uppercase",
          marginBottom: 8,
        }}
      >
        Positions (FK coordinates)
      </div>

      <PosEditor
        label="📍 Pick Position"
        color="#1D9E75"
        pos={config.pickPos}
        onChange={onSetPickPos}
        disabled={isRunning}
        robotId={robotId}
      />

      <PosEditor
        label="📦 Place Position"
        color="#7F77DD"
        pos={config.placePos}
        onChange={onSetPlacePos}
        disabled={isRunning}
        robotId={robotId}
      />

      {/* Footer */}
      <div
        style={{
          marginTop: 8,
          paddingTop: 10,
          borderTop: "1px solid rgba(255,255,255,0.04)",
          fontSize: 9,
          color: "#444",
          lineHeight: 1.7,
          textAlign: "center",
        }}
      >
        Amber = waiting · Green = held · Purple = placed
        <br />
        Coordinates in FK space (meters)
      </div>
    </div>
  );
}
