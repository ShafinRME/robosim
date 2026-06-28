"use client";

import { useState } from "react";
import {
  BenchmarkReport,
  IKBenchmarkResult,
  WorkspaceBenchmarkResult,
  SmoothnessBenchmarkResult,
  ManipulabilityBenchmarkResult,
} from "@/lib/benchmarkRunner";
import { BenchmarkStatus, BenchmarkConfig } from "@/hooks/useBenchmark";

// ─── Props ────────────────────────────────────────────────────────────────────

interface BenchmarkPanelProps {
  status: BenchmarkStatus;
  isRunning: boolean;
  progress: number;
  report: BenchmarkReport | null;
  config: BenchmarkConfig;
  robotName: string;
  onUpdateConfig: (patch: Partial<BenchmarkConfig>) => void;
  onRunSuite: () => void;
  onRunSingle: (
    b: "ik" | "workspace" | "smoothness" | "manipulability",
  ) => void;
  onReset: () => void;
  onExport: () => void;
}

// ─── Status label map ─────────────────────────────────────────────────────────

const STATUS_LABELS: Record<BenchmarkStatus, string> = {
  idle: "Ready",
  running_ik: "Running IK Benchmark...",
  running_workspace: "Running Workspace Benchmark...",
  running_smoothness: "Running Smoothness Benchmark...",
  running_manipulability: "Running Manipulability Benchmark...",
  complete: "Complete",
};

// ─── Stat Row ─────────────────────────────────────────────────────────────────

function StatRow({
  label,
  value,
  unit,
  color = "#ccc",
  highlight = false,
}: {
  label: string;
  value: string | number;
  unit?: string;
  color?: string;
  highlight?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "4px 0",
        borderBottom: "1px solid rgba(255,255,255,0.03)",
        background: highlight ? "rgba(127,119,221,0.05)" : "transparent",
      }}
    >
      <span style={{ fontSize: 9, color: "#666" }}>{label}</span>
      <span
        style={{
          fontSize: 10,
          fontFamily: "monospace",
          color,
          fontWeight: highlight ? 700 : 500,
        }}
      >
        {value}
        {unit && <span style={{ color: "#555", fontSize: 9 }}> {unit}</span>}
      </span>
    </div>
  );
}

// ─── Mini histogram ───────────────────────────────────────────────────────────

function MiniHistogram({
  data,
  color,
  label,
}: {
  data: number[];
  color: string;
  label: string;
}) {
  const max = Math.max(...data, 1);
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 9, color: "#555", marginBottom: 4 }}>{label}</div>
      <div
        style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 40 }}
      >
        {data.map((v, i) => (
          <div
            key={i}
            title={`Bin ${i + 1}: ${v}`}
            style={{
              flex: 1,
              height: `${Math.max(4, (v / max) * 100)}%`,
              background: color,
              borderRadius: "2px 2px 0 0",
              opacity: 0.7 + (v / max) * 0.3,
              transition: "height 0.3s ease",
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Result sections ──────────────────────────────────────────────────────────

function IKResultSection({ ik }: { ik: IKBenchmarkResult }) {
  return (
    <div
      style={{
        borderRadius: 8,
        border: "1px solid rgba(127,119,221,0.2)",
        background: "rgba(127,119,221,0.04)",
        padding: "10px 12px",
        marginBottom: 8,
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: "#7F77DD",
          marginBottom: 8,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>🎯 IK Benchmark</span>
        <span
          style={{
            fontSize: 12,
            color:
              ik.successRate >= 90
                ? "#1D9E75"
                : ik.successRate >= 70
                  ? "#FBBF24"
                  : "#EF4444",
          }}
        >
          {ik.successRate.toFixed(1)}%
        </span>
      </div>
      <StatRow
        label="Success Rate"
        value={`${ik.successCount} / ${ik.totalTargets}`}
        color={ik.successRate >= 90 ? "#1D9E75" : "#FBBF24"}
        highlight
      />
      <StatRow
        label="Mean Convergence"
        value={ik.meanConvergenceMs.toFixed(1)}
        unit="ms"
        color="#7F77DD"
      />
      <StatRow
        label="Mean Iterations"
        value={ik.meanIterations.toFixed(0)}
        color="#aaa"
      />
      <StatRow
        label="Mean Position Error"
        value={ik.meanPositionError.toFixed(4)}
        unit="m"
        color="#aaa"
      />
      <StatRow
        label="Min Error"
        value={ik.minPositionError.toFixed(4)}
        unit="m"
        color="#1D9E75"
      />
      <StatRow
        label="Max Error"
        value={ik.maxPositionError.toFixed(4)}
        unit="m"
        color="#EF4444"
      />
      <MiniHistogram
        data={ik.errorDistribution}
        color="#7F77DD"
        label="Error distribution (0 → 0.5m)"
      />
    </div>
  );
}

function WorkspaceResultSection({ ws }: { ws: WorkspaceBenchmarkResult }) {
  return (
    <div
      style={{
        borderRadius: 8,
        border: "1px solid rgba(29,158,117,0.2)",
        background: "rgba(29,158,117,0.04)",
        padding: "10px 12px",
        marginBottom: 8,
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: "#1D9E75",
          marginBottom: 8,
        }}
      >
        🗺 Workspace Benchmark
      </div>
      <StatRow
        label="Max Reach"
        value={ws.maxReach}
        unit="m"
        color="#1D9E75"
        highlight
      />
      <StatRow label="Min Reach" value={ws.minReach} unit="m" color="#aaa" />
      <StatRow label="Mean Reach" value={ws.meanReach} unit="m" color="#aaa" />
      <StatRow
        label="Volume Estimate"
        value={ws.volumeEstimate}
        unit="m³"
        color="#FBBF24"
      />
      <StatRow
        label="Height Range"
        value={`${ws.heightRange.min} → ${ws.heightRange.max}`}
        unit="m"
        color="#aaa"
      />
      <StatRow
        label="Samples"
        value={ws.sampleCount.toLocaleString()}
        color="#555"
      />
    </div>
  );
}

function SmoothnessResultSection({
  smoothness,
}: {
  smoothness: SmoothnessBenchmarkResult[];
}) {
  return (
    <div
      style={{
        borderRadius: 8,
        border: "1px solid rgba(251,191,36,0.2)",
        background: "rgba(251,191,36,0.04)",
        padding: "10px 12px",
        marginBottom: 8,
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: "#FBBF24",
          marginBottom: 8,
        }}
      >
        📈 Trajectory Smoothness
      </div>
      {smoothness.map((s) => (
        <div key={s.profileName} style={{ marginBottom: 8 }}>
          <div
            style={{
              fontSize: 9,
              fontWeight: 700,
              color: s.profileName === "Minimum Jerk" ? "#FBBF24" : "#888",
              marginBottom: 4,
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            {s.profileName}
          </div>
          <StatRow
            label="Smoothness Score"
            value={`${s.smoothnessScore} / 100`}
            color={
              s.smoothnessScore >= 80
                ? "#1D9E75"
                : s.smoothnessScore >= 50
                  ? "#FBBF24"
                  : "#EF4444"
            }
            highlight
          />
          <StatRow label="Jerk RMS" value={s.jerkRMS.toFixed(4)} color="#aaa" />
          <StatRow
            label="Peak Acceleration"
            value={s.accelPeak.toFixed(4)}
            color="#aaa"
          />
          <StatRow
            label="Peak Velocity"
            value={s.velocityPeak.toFixed(4)}
            color="#aaa"
          />
        </div>
      ))}
    </div>
  );
}

function ManipulabilityResultSection({
  manip,
}: {
  manip: ManipulabilityBenchmarkResult;
}) {
  return (
    <div
      style={{
        borderRadius: 8,
        border: "1px solid rgba(216,90,48,0.2)",
        background: "rgba(216,90,48,0.04)",
        padding: "10px 12px",
        marginBottom: 8,
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: "#D85A30",
          marginBottom: 8,
        }}
      >
        ⚙ Manipulability Benchmark
      </div>
      <StatRow
        label="Mean Manipulability"
        value={manip.meanManipulability}
        color="#D85A30"
        highlight
      />
      <StatRow label="Min" value={manip.minManipulability} color="#EF4444" />
      <StatRow label="Max" value={manip.maxManipulability} color="#1D9E75" />
      <StatRow label="Std Dev" value={manip.stddev} color="#aaa" />
      <StatRow
        label="Near-Singular"
        value={`${manip.singularPercent}%`}
        color={
          manip.singularPercent > 30
            ? "#EF4444"
            : manip.singularPercent > 10
              ? "#FBBF24"
              : "#1D9E75"
        }
      />
      <MiniHistogram
        data={manip.distribution}
        color="#D85A30"
        label="Manipulability distribution"
      />
    </div>
  );
}

// ─── Config toggle ────────────────────────────────────────────────────────────

function ConfigToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "4px 0",
      }}
    >
      <span style={{ fontSize: 10, color: checked ? "#ccc" : "#555" }}>
        {label}
      </span>
      <button
        onClick={() => onChange(!checked)}
        style={{
          width: 32,
          height: 16,
          borderRadius: 8,
          border: "none",
          background: checked
            ? "rgba(127,119,221,0.6)"
            : "rgba(255,255,255,0.1)",
          cursor: "pointer",
          position: "relative",
          transition: "background 0.2s ease",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#fff",
            position: "absolute",
            top: 2,
            left: checked ? 18 : 2,
            transition: "left 0.2s ease",
          }}
        />
      </button>
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function BenchmarkPanel({
  status,
  isRunning,
  progress,
  report,
  config,
  robotName,
  onUpdateConfig,
  onRunSuite,
  onRunSingle,
  onReset,
  onExport,
}: BenchmarkPanelProps) {
  const [showConfig, setShowConfig] = useState(false);
  const isDone = status === "complete";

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
        Standardized benchmarks for IK performance, workspace coverage,
        trajectory smoothness, and manipulability distribution.
      </div>

      {/* Robot badge */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "6px 10px",
          borderRadius: 8,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
          marginBottom: 12,
        }}
      >
        <span style={{ fontSize: 10, color: "#777" }}>Robot</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: "#fff" }}>
          {robotName}
        </span>
      </div>

      {/* Status indicator */}
      {status !== "idle" && (
        <div
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            background: isDone
              ? "rgba(29,158,117,0.08)"
              : "rgba(127,119,221,0.08)",
            border: `1px solid ${isDone ? "rgba(29,158,117,0.25)" : "rgba(127,119,221,0.25)"}`,
            marginBottom: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: isDone ? 0 : 6,
            }}
          >
            <span
              style={{
                fontSize: 10,
                color: isDone ? "#1D9E75" : "#7F77DD",
                fontWeight: 600,
              }}
            >
              {STATUS_LABELS[status]}
            </span>
            <span
              style={{
                fontSize: 10,
                fontFamily: "monospace",
                color: isDone ? "#1D9E75" : "#7F77DD",
              }}
            >
              {progress}%
            </span>
          </div>
          {!isDone && (
            <div
              style={{
                height: 3,
                borderRadius: 3,
                background: "rgba(255,255,255,0.06)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progress}%`,
                  borderRadius: 3,
                  background: "#7F77DD",
                  transition: "width 0.3s ease",
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Main action buttons */}
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button
          onClick={onRunSuite}
          disabled={isRunning}
          style={{
            flex: 1,
            padding: "9px 0",
            borderRadius: 8,
            border: "1px solid rgba(127,119,221,0.5)",
            background: isRunning
              ? "rgba(127,119,221,0.05)"
              : "rgba(127,119,221,0.15)",
            color: isRunning ? "#444" : "#7F77DD",
            fontSize: 11,
            fontWeight: 700,
            cursor: isRunning ? "not-allowed" : "pointer",
            letterSpacing: 0.5,
            transition: "all 0.2s ease",
          }}
        >
          {isRunning ? "⏳ Running..." : "▶ Run Full Suite"}
        </button>

        <button
          onClick={onReset}
          disabled={isRunning}
          style={{
            padding: "9px 12px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.04)",
            color: isRunning ? "#333" : "#666",
            fontSize: 11,
            cursor: isRunning ? "not-allowed" : "pointer",
          }}
        >
          ↺
        </button>
      </div>

      {/* Individual benchmark buttons */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 5,
          marginBottom: 10,
        }}
      >
        {[
          {
            key: "ik" as const,
            label: "🎯 IK",
            color: "#7F77DD",
            enabled: config.runIK,
          },
          {
            key: "workspace" as const,
            label: "🗺 Workspace",
            color: "#1D9E75",
            enabled: config.runWorkspace,
          },
          {
            key: "smoothness" as const,
            label: "📈 Smoothness",
            color: "#FBBF24",
            enabled: config.runSmoothness,
          },
          {
            key: "manipulability" as const,
            label: "⚙ Manipulability",
            color: "#D85A30",
            enabled: config.runManipulability,
          },
        ].map(({ key, label, color }) => (
          <button
            key={key}
            onClick={() => onRunSingle(key)}
            disabled={isRunning}
            style={{
              padding: "6px 0",
              borderRadius: 6,
              border: `1px solid ${color}33`,
              background: `${color}0a`,
              color: isRunning ? "#444" : color,
              fontSize: 9,
              fontWeight: 600,
              cursor: isRunning ? "not-allowed" : "pointer",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              if (!isRunning) e.currentTarget.style.background = `${color}18`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = `${color}0a`;
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Config toggle */}
      <button
        onClick={() => setShowConfig((v) => !v)}
        style={{
          width: "100%",
          padding: "6px 10px",
          borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.07)",
          background: "rgba(255,255,255,0.02)",
          color: "#555",
          fontSize: 10,
          cursor: "pointer",
          textAlign: "left",
          marginBottom: showConfig ? 8 : 12,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>⚙ Configuration</span>
        <span>{showConfig ? "▲" : "▼"}</span>
      </button>

      {/* Config panel */}
      {showConfig && (
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 8,
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.06)",
            marginBottom: 12,
          }}
        >
          <ConfigToggle
            label="IK Benchmark"
            checked={config.runIK}
            onChange={(v) => onUpdateConfig({ runIK: v })}
          />
          <ConfigToggle
            label="Workspace Benchmark"
            checked={config.runWorkspace}
            onChange={(v) => onUpdateConfig({ runWorkspace: v })}
          />
          <ConfigToggle
            label="Smoothness Benchmark"
            checked={config.runSmoothness}
            onChange={(v) => onUpdateConfig({ runSmoothness: v })}
          />
          <ConfigToggle
            label="Manipulability Benchmark"
            checked={config.runManipulability}
            onChange={(v) => onUpdateConfig({ runManipulability: v })}
          />

          <div
            style={{
              height: 1,
              background: "rgba(255,255,255,0.05)",
              margin: "8px 0",
            }}
          />

          {/* Sample counts */}
          {[
            {
              label: "IK Targets",
              key: "ikTargetCount" as const,
              min: 50,
              max: 500,
              step: 50,
              value: config.ikTargetCount,
            },
            {
              label: "Workspace Samples",
              key: "workspaceSamples" as const,
              min: 500,
              max: 5000,
              step: 500,
              value: config.workspaceSamples,
            },
            {
              label: "Manipulability Samples",
              key: "manipulabilitySamples" as const,
              min: 100,
              max: 1000,
              step: 100,
              value: config.manipulabilitySamples,
            },
          ].map(({ label, key, min, max, step, value }) => (
            <div key={key} style={{ marginBottom: 8 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 3,
                }}
              >
                <span style={{ fontSize: 9, color: "#555" }}>{label}</span>
                <span
                  style={{
                    fontSize: 9,
                    color: "#7F77DD",
                    fontFamily: "monospace",
                  }}
                >
                  {value.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(e) =>
                  onUpdateConfig({ [key]: parseInt(e.target.value) })
                }
                style={{ width: "100%", accentColor: "#7F77DD" }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Results */}
      {report && (
        <>
          {/* Summary */}
          <div
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              background: "rgba(29,158,117,0.06)",
              border: "1px solid rgba(29,158,117,0.2)",
              marginBottom: 10,
            }}
          >
            <div
              style={{
                fontSize: 9,
                color: "#1D9E75",
                fontWeight: 700,
                marginBottom: 6,
                letterSpacing: 0.5,
                textTransform: "uppercase",
              }}
            >
              Summary
            </div>
            {report.summary.map((line, i) => (
              <div
                key={i}
                style={{
                  fontSize: 9,
                  color: "#888",
                  lineHeight: 1.6,
                  marginBottom: 2,
                }}
              >
                · {line}
              </div>
            ))}
            <div style={{ fontSize: 9, color: "#555", marginTop: 4 }}>
              Duration: {report.durationMs.toFixed(0)}ms
            </div>
          </div>

          {/* Individual results */}
          {report.ik && <IKResultSection ik={report.ik} />}
          {report.workspace && <WorkspaceResultSection ws={report.workspace} />}
          {report.smoothness && (
            <SmoothnessResultSection smoothness={report.smoothness} />
          )}
          {report.manipulability && (
            <ManipulabilityResultSection manip={report.manipulability} />
          )}

          {/* Export */}
          <button
            onClick={onExport}
            style={{
              width: "100%",
              padding: "9px 0",
              borderRadius: 10,
              border: "1px solid rgba(29,158,117,0.4)",
              background: "rgba(29,158,117,0.12)",
              color: "#1D9E75",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              letterSpacing: 0.5,
              marginTop: 4,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(29,158,117,0.22)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(29,158,117,0.12)";
            }}
          >
            ⬇ Export JSON Report
          </button>
        </>
      )}

      {/* Footer */}
      <div
        style={{
          marginTop: 12,
          paddingTop: 10,
          borderTop: "1px solid rgba(255,255,255,0.04)",
          fontSize: 9,
          color: "#444",
          lineHeight: 1.7,
          textAlign: "center",
        }}
      >
        IK: random FK-generated targets · Workspace: Monte Carlo
        <br />
        Smoothness: min-jerk vs linear · Manipulability: joint space sampling
      </div>
    </div>
  );
}
