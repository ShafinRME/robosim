"use client";

import { useState } from "react";
import { WorkspaceStats } from "@/lib/workspaceAnalyzer";
import { RobotConfig } from "@/types/robot";
import {
  buildWorkspacePLY,
  buildCombinedWorkspacePLY,
  downloadPLY,
  generatePLYFilename,
  generateCombinedPLYFilename,
} from "@/lib/plyExporter";

// ─── Props ────────────────────────────────────────────────────────────────────

interface WorkspaceComparePanelProps {
  configs: RobotConfig[];
  workspaceStats: Map<string, WorkspaceStats>;
  visibleWorkspaces: Set<string>;
  isComputing: boolean;
  onToggleWorkspace: (robotId: string) => void;
  onGenerateAll: () => void;
  onClearAll: () => void;
  importedRobot?: RobotConfig | null;
}

// ─── Stat Row ─────────────────────────────────────────────────────────────────

function StatRow({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "3px 0",
        borderBottom: "1px solid rgba(255,255,255,0.04)",
      }}
    >
      <span style={{ fontSize: 10, color: "#666" }}>{label}</span>
      <span
        style={{
          fontSize: 10,
          color,
          fontFamily: "monospace",
          fontWeight: 600,
        }}
      >
        {value}
      </span>
    </div>
  );
}

// ─── Robot Workspace Card ─────────────────────────────────────────────────────

function RobotCard({
  config,
  stats,
  isVisible,
  isComputing,
  onToggle,
}: {
  config: RobotConfig;
  stats: WorkspaceStats | undefined;
  isVisible: boolean;
  isComputing: boolean;
  onToggle: () => void;
}) {
  const handleExportPLY = () => {
    if (!stats) return;
    const ply = buildWorkspacePLY(stats);
    downloadPLY(ply, generatePLYFilename(config.name));
  };
  const hasStats = !!stats;

  return (
    <div
      style={{
        borderRadius: 10,
        border: `1px solid ${isVisible ? `${config.color}44` : "rgba(255,255,255,0.08)"}`,
        background: isVisible ? `${config.color}0a` : "rgba(255,255,255,0.02)",
        padding: "10px 12px",
        marginBottom: 8,
        transition: "all 0.2s ease",
      }}
    >
      {/* Card Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: hasStats ? 10 : 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Color dot */}
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: config.color,
              boxShadow: isVisible ? `0 0 6px ${config.color}` : "none",
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>
              {config.name}
            </div>
            <div style={{ fontSize: 9, color: "#555" }}>
              {config.dof}-DOF · {config.joints.length} joints
            </div>
          </div>
        </div>

        {/* Toggle button */}
        <button
          onClick={onToggle}
          disabled={isComputing}
          style={{
            fontSize: 10,
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: 6,
            border: `1px solid ${isVisible ? `${config.color}66` : "rgba(255,255,255,0.12)"}`,
            background: isVisible
              ? `${config.color}22`
              : "rgba(255,255,255,0.05)",
            color: isVisible ? config.color : "#666",
            cursor: isComputing ? "not-allowed" : "pointer",
            transition: "all 0.2s ease",
            minWidth: 60,
          }}
        >
          {isComputing && !hasStats
            ? "..."
            : isVisible
              ? "Hide"
              : hasStats
                ? "Show"
                : "Generate"}
        </button>
      </div>

      {/* Stats */}
      {hasStats && (
        <div>
          <StatRow
            label="Max Reach"
            value={`${stats.maxReach.toFixed(2)} m`}
            color={config.color}
          />
          <StatRow
            label="Min Reach"
            value={`${stats.minReach.toFixed(2)} m`}
            color="#888"
          />
          <StatRow
            label="Height Range"
            value={`${stats.heightMin.toFixed(2)} → ${stats.heightMax.toFixed(2)} m`}
            color="#888"
          />
          <StatRow
            label="Est. Volume"
            value={`${stats.volumeEst.toFixed(2)} m³`}
            color="#FBBF24"
          />
          <StatRow
            label="Samples"
            value={stats.sampleCount.toLocaleString()}
            color="#555"
          />
          <button
            onClick={handleExportPLY}
            style={{
              width: "100%",
              marginTop: 8,
              padding: "6px 0",
              borderRadius: 6,
              border: `1px solid ${config.color}33`,
              background: `${config.color}11`,
              color: config.color,
              fontSize: 10,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            ⬇ Export PLY
          </button>
        </div>
      )}

      {/* No stats yet */}
      {!hasStats && !isComputing && (
        <div
          style={{
            fontSize: 9,
            color: "#444",
            marginTop: 6,
            textAlign: "center",
          }}
        >
          Click Generate to compute workspace
        </div>
      )}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function WorkspaceComparePanel({
  configs,
  workspaceStats,
  visibleWorkspaces,
  isComputing,
  onToggleWorkspace,
  onGenerateAll,
  onClearAll,
  importedRobot,
}: WorkspaceComparePanelProps) {
  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* Action buttons */}
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button
          onClick={onGenerateAll}
          disabled={isComputing}
          style={{
            flex: 1,
            padding: "8px 0",
            borderRadius: 8,
            border: "1px solid rgba(127,119,221,0.4)",
            background: isComputing
              ? "rgba(127,119,221,0.08)"
              : "rgba(127,119,221,0.18)",
            color: isComputing ? "#555" : "#7F77DD",
            fontSize: 11,
            fontWeight: 700,
            cursor: isComputing ? "not-allowed" : "pointer",
            transition: "all 0.2s ease",
            letterSpacing: 0.5,
          }}
        >
          {isComputing ? "⏳ Computing..." : "⚡ Generate All"}
        </button>

        <button
          onClick={onClearAll}
          disabled={isComputing}
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.04)",
            color: "#666",
            fontSize: 11,
            fontWeight: 600,
            cursor: isComputing ? "not-allowed" : "pointer",
          }}
        >
          ✕ Clear
        </button>
      </div>

      {/* Export all as combined PLY */}
      {workspaceStats.size > 0 && (
        <button
          onClick={() => {
            const visibleStats = Array.from(workspaceStats.values()).filter(
              (s) => visibleWorkspaces.has(s.robotId),
            );
            const target =
              visibleStats.length > 0
                ? visibleStats
                : Array.from(workspaceStats.values());
            const ply = buildCombinedWorkspacePLY(target);
            downloadPLY(ply, generateCombinedPLYFilename());
          }}
          style={{
            width: "100%",
            marginBottom: 14,
            padding: "8px 0",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.03)",
            color: "#aaa",
            fontSize: 10,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          ⬇ Export All as Combined PLY
        </button>
      )}

      {/* Computing indicator */}
      {isComputing && (
        <div
          style={{
            background: "rgba(127,119,221,0.08)",
            border: "1px solid rgba(127,119,221,0.2)",
            borderRadius: 8,
            padding: "8px 12px",
            marginBottom: 12,
            fontSize: 10,
            color: "#7F77DD",
            textAlign: "center",
          }}
        >
          Computing workspace samples... this may take a moment
        </div>
      )}

      {/* Built-in robot cards */}
      {configs.map((config) => (
        <RobotCard
          key={config.id}
          config={config}
          stats={workspaceStats.get(config.id)}
          isVisible={visibleWorkspaces.has(config.id)}
          isComputing={isComputing}
          onToggle={() => onToggleWorkspace(config.id)}
        />
      ))}

      {/* Imported robot card — shown only when a URDF robot is loaded */}
      {importedRobot && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              margin: "10px 0 8px",
            }}
          >
            <div
              style={{ flex: 1, height: 1, background: "rgba(212,83,126,0.2)" }}
            />
            <span
              style={{
                fontSize: 9,
                color: "#D4537E",
                letterSpacing: 1,
                fontWeight: 700,
              }}
            >
              IMPORTED
            </span>
            <div
              style={{ flex: 1, height: 1, background: "rgba(212,83,126,0.2)" }}
            />
          </div>
          <RobotCard
            key={importedRobot.id}
            config={importedRobot}
            stats={workspaceStats.get(importedRobot.id)}
            isVisible={visibleWorkspaces.has(importedRobot.id)}
            isComputing={isComputing}
            onToggle={() => onToggleWorkspace(importedRobot.id)}
          />
        </>
      )}

      {/* Legend */}
      <div
        style={{
          marginTop: 8,
          padding: "8px 12px",
          background: "rgba(255,255,255,0.02)",
          borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div
          style={{
            fontSize: 9,
            color: "#555",
            marginBottom: 6,
            letterSpacing: 1,
          }}
        >
          POINT CLOUD LEGEND
        </div>
        {[...configs, ...(importedRobot ? [importedRobot] : [])].map(
          (config) => (
            <div
              key={config.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                marginBottom: 4,
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: config.color,
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 9, color: "#666" }}>
                {config.name} workspace
              </span>
            </div>
          ),
        )}
        <div style={{ fontSize: 9, color: "#444", marginTop: 4 }}>
          3000 Monte Carlo samples per robot
        </div>
      </div>
    </div>
  );
}
