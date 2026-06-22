"use client";

import { useState, useCallback } from "react";
import { RobotConfig } from "@/types/robot";
import { DHParamKey } from "@/hooks/useDHEditor";

// ─── Props ────────────────────────────────────────────────────────────────────

interface DHEditorPanelProps {
  config: RobotConfig;
  hasEdits: boolean;
  onUpdate: (jointIndex: number, param: DHParamKey, value: number) => void;
  onReset: () => void;
  onExport: () => void;
}

// ─── DH column definitions ────────────────────────────────────────────────────

const DH_COLS: { key: DHParamKey; label: string; unit: string }[] = [
  { key: "a", label: "a", unit: "m" },
  { key: "d", label: "d", unit: "m" },
  { key: "alpha", label: "α", unit: "rad" },
  { key: "theta", label: "θ₀", unit: "rad" },
];

// ─── Editable Cell ────────────────────────────────────────────────────────────

interface EditableCellProps {
  value: number;
  onConfirm: (val: number) => void;
}

function EditableCell({ value, onConfirm }: EditableCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const startEdit = useCallback(() => {
    setDraft(value.toFixed(4));
    setEditing(true);
  }, [value]);

  const confirmEdit = useCallback(() => {
    const parsed = parseFloat(draft);
    if (isNaN(parsed) || !isFinite(parsed)) {
      // Invalid input — revert to original value silently
      setEditing(false);
      return;
    }
    onConfirm(parsed);
    setEditing(false);
  }, [draft, onConfirm]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") confirmEdit();
      if (e.key === "Escape") setEditing(false);
    },
    [confirmEdit],
  );

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={confirmEdit}
        onKeyDown={handleKeyDown}
        style={{
          width: "100%",
          background: "rgba(127,119,221,0.15)",
          border: "1px solid rgba(127,119,221,0.6)",
          borderRadius: 4,
          color: "#fff",
          fontSize: 10,
          fontFamily: "monospace",
          padding: "2px 4px",
          outline: "none",
          textAlign: "right",
        }}
      />
    );
  }

  return (
    <div
      onClick={startEdit}
      title="Click to edit"
      style={{
        cursor: "text",
        color: "#ccc",
        fontSize: 10,
        fontFamily: "monospace",
        textAlign: "right",
        padding: "2px 4px",
        borderRadius: 4,
        border: "1px solid transparent",
        transition: "all 0.15s ease",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.border =
          "1px solid rgba(127,119,221,0.3)";
        (e.currentTarget as HTMLDivElement).style.background =
          "rgba(127,119,221,0.08)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.border =
          "1px solid transparent";
        (e.currentTarget as HTMLDivElement).style.background = "transparent";
      }}
    >
      {value.toFixed(4)}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function DHEditorPanel({
  config,
  hasEdits,
  onUpdate,
  onReset,
  onExport,
}: DHEditorPanelProps) {
  const [collapsed, setCollapsed] = useState(false);

  // URDF-imported robots use raw transforms — DH params don't apply
  const isURDFRobot = config.joints.some((j) => j.rawTransform != null);

  return (
    <div
      style={{
        width: "100%",
        userSelect: "none",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: collapsed ? 0 : 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              color: "#fff",
              fontWeight: 700,
              fontSize: 13,
              letterSpacing: 1,
            }}
          >
            🔧 DH EDITOR
          </span>
          <span
            style={{
              fontSize: 10,
              color: "rgba(255,255,255,0.35)",
              fontWeight: 400,
            }}
          >
            {config.name}
          </span>
          {hasEdits && (
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: "#FBBF24",
                background: "rgba(251,191,36,0.15)",
                border: "1px solid rgba(251,191,36,0.4)",
                borderRadius: 4,
                padding: "1px 6px",
                letterSpacing: 0.5,
              }}
            >
              MODIFIED
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {/* Export */}
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onExport}
            style={{
              fontSize: 10,
              padding: "3px 8px",
              borderRadius: 6,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(255,255,255,0.05)",
              color: "#888",
              cursor: "pointer",
            }}
          >
            ⬇ JSON
          </button>

          {/* Reset */}
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onReset}
            style={{
              fontSize: 10,
              padding: "3px 8px",
              borderRadius: 6,
              border: `1px solid ${hasEdits ? "rgba(251,191,36,0.5)" : "rgba(255,255,255,0.1)"}`,
              background: hasEdits
                ? "rgba(251,191,36,0.12)"
                : "rgba(255,255,255,0.05)",
              color: hasEdits ? "#FBBF24" : "#666",
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
          >
            ↺ Reset
          </button>

          {/* Collapse */}
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setCollapsed((v) => !v)}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 4,
              color: "rgba(255,255,255,0.5)",
              width: 22,
              height: 22,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              flexShrink: 0,
            }}
          >
            {collapsed ? "▼" : "▲"}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* URDF notice — shown instead of editor for imported robots */}
          {isURDFRobot && (
            <div
              style={{
                padding: "14px 12px",
                borderRadius: 10,
                background: "rgba(212,83,126,0.08)",
                border: "1px solid rgba(212,83,126,0.25)",
                marginBottom: 10,
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 18, marginBottom: 6 }}>🤖</div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#D4537E",
                  marginBottom: 4,
                }}
              >
                URDF Robot
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: "rgba(255,255,255,0.35)",
                  lineHeight: 1.6,
                }}
              >
                This robot uses raw 4×4 transforms from URDF.
                <br />
                DH parameter editing is not available.
                <br />
                Switch to UR5, SCARA, or 3-DOF to edit DH params.
              </div>
            </div>
          )}

          {/* Column headers — only for DH robots */}
          {!isURDFRobot && (
            <>
              {/* Column headers */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "80px repeat(4, 1fr)",
                  gap: 4,
                  marginBottom: 6,
                  paddingBottom: 6,
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <div style={{ fontSize: 10, color: "#888" }}>Joint</div>
                {DH_COLS.map((col) => (
                  <div
                    key={col.key}
                    title={
                      col.key === "a"
                        ? "Link length: 0 to 5.0m"
                        : col.key === "d"
                          ? "Joint offset: -5.0 to 5.0m"
                          : col.key === "alpha"
                            ? "Twist angle: -2π to 2π rad"
                            : "Joint offset: -2π to 2π rad"
                    }
                    style={{
                      fontSize: 10,
                      color: "#999",
                      textAlign: "right",
                      fontFamily: "monospace",
                      cursor: "help",
                    }}
                  >
                    {col.label}
                    <span style={{ color: "#666", marginLeft: 2 }}>
                      ({col.unit})
                    </span>
                  </div>
                ))}
              </div>

              {/* Joint rows */}
              {config.joints.map((joint, i) => (
                <div
                  key={i}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "80px repeat(4, 1fr)",
                    gap: 4,
                    alignItems: "center",
                    marginBottom: 4,
                    padding: "4px 0",
                    borderBottom: "1px solid rgba(255,255,255,0.03)",
                  }}
                >
                  {/* Joint name */}
                  <div>
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: config.color,
                      }}
                    >
                      J{i + 1}
                    </div>
                    <div
                      style={{
                        fontSize: 9,
                        color: "#444",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {joint.name}
                    </div>
                  </div>

                  {/* DH parameter cells */}
                  {DH_COLS.map((col) => (
                    <EditableCell
                      key={col.key}
                      value={joint.dhParams[col.key]}
                      onConfirm={(val) => onUpdate(i, col.key, val)}
                    />
                  ))}
                </div>
              ))}

              {/* Footer hint */}
              <div
                style={{
                  marginTop: 8,
                  paddingTop: 8,
                  borderTop: "1px solid rgba(255,255,255,0.04)",
                  fontSize: 10,
                  color: "#777",
                  textAlign: "center",
                  lineHeight: 1.6,
                }}
              >
                Click any value to edit · Enter to confirm · Esc to cancel
                <br />
                <span style={{ color: "#555" }}>
                  a: [0, 5m] · d: [-5, 5m] · α,θ₀: [-2π, 2π rad]
                </span>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
