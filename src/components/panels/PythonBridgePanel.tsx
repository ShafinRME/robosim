"use client";

import { useState } from "react";
import { RobotConfig } from "@/types/robot";
import {
  buildMetadata,
  generatePythonScript,
  generateNotebook,
  generateReadme,
  downloadTextFile,
} from "@/lib/pythonBridgeGenerator";

// ─── Props ────────────────────────────────────────────────────────────────────

interface PythonBridgePanelProps {
  config: RobotConfig;
  sampleCount: number;
  isRecording: boolean;
  onOpenExport: () => void;
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function Badge({
  label,
  color,
  bg,
  border,
}: {
  label: string;
  color: string;
  bg: string;
  border: string;
}) {
  return (
    <span
      style={{
        fontSize: 9,
        fontWeight: 700,
        color,
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 4,
        padding: "1px 6px",
        letterSpacing: 0.5,
      }}
    >
      {label}
    </span>
  );
}

// ─── Download Row ─────────────────────────────────────────────────────────────

function DownloadRow({
  icon,
  label,
  sublabel,
  color,
  onClick,
  disabled,
}: {
  icon: string;
  label: string;
  sublabel: string;
  color: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 12px",
        borderRadius: 8,
        border: `1px solid ${hovered && !disabled ? `${color}55` : "rgba(255,255,255,0.07)"}`,
        background:
          hovered && !disabled ? `${color}12` : "rgba(255,255,255,0.03)",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "all 0.15s ease",
        marginBottom: 6,
        opacity: disabled ? 0.4 : 1,
        textAlign: "left",
      }}
    >
      <span style={{ fontSize: 20, flexShrink: 0 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: hovered && !disabled ? color : "#ccc",
            transition: "color 0.15s",
          }}
        >
          {label}
        </div>
        <div style={{ fontSize: 9, color: "#555", marginTop: 1 }}>
          {sublabel}
        </div>
      </div>
      <span style={{ fontSize: 12, color: "#444" }}>⬇</span>
    </button>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function PythonBridgePanel({
  config,
  sampleCount,
  isRecording,
  onOpenExport,
}: PythonBridgePanelProps) {
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  const hasSamples = sampleCount > 0;

  const markDownloaded = (key: string) => {
    setDownloaded((prev) => new Set(prev).add(key));
  };

  const meta = buildMetadata(config, sampleCount);

  const handleDownloadPy = () => {
    const script = generatePythonScript(meta);
    downloadTextFile(script, `robosim_analysis_${meta.exportDate}.py`);
    markDownloaded("py");
  };

  const handleDownloadNotebook = () => {
    const script = generatePythonScript(meta);
    const nb = generateNotebook(meta, script);
    downloadTextFile(nb, `robosim_analysis_${meta.exportDate}.ipynb`);
    markDownloaded("nb");
  };

  const handleDownloadReadme = () => {
    const readme = generateReadme(meta);
    downloadTextFile(readme, "README.txt");
    markDownloaded("readme");
  };

  const handleDownloadAll = () => {
    const script = generatePythonScript(meta);
    const nb = generateNotebook(meta, script);
    const readme = generateReadme(meta);
    downloadTextFile(script, `robosim_analysis_${meta.exportDate}.py`);
    setTimeout(() => {
      downloadTextFile(nb, `robosim_analysis_${meta.exportDate}.ipynb`);
    }, 200);
    setTimeout(() => {
      downloadTextFile(readme, "README.txt");
    }, 400);
    markDownloaded("py");
    markDownloaded("nb");
    markDownloaded("readme");
  };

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
        Generate ready-to-run Python scripts and Jupyter notebooks from your
        RoboSim session data.
      </div>

      {/* Robot info card */}
      <div
        style={{
          padding: "10px 12px",
          borderRadius: 8,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
          marginBottom: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 6,
          }}
        >
          <span style={{ fontSize: 10, color: "#666" }}>Active Robot</span>
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: config.color,
              boxShadow: `0 0 6px ${config.color}`,
            }}
          />
        </div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: "#fff",
            marginBottom: 2,
          }}
        >
          {config.name}
        </div>
        <div style={{ fontSize: 10, color: config.color }}>
          {config.dof}-DOF · {config.joints.map((j) => j.name).join(", ")}
        </div>
      </div>

      {/* Session data status */}
      <div
        style={{
          padding: "10px 12px",
          borderRadius: 8,
          background: hasSamples
            ? "rgba(29,158,117,0.06)"
            : "rgba(255,255,255,0.02)",
          border: `1px solid ${hasSamples ? "rgba(29,158,117,0.2)" : "rgba(255,255,255,0.06)"}`,
          marginBottom: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 10, color: "#666" }}>Session Data</span>
          {isRecording ? (
            <Badge
              label="● RECORDING"
              color="#EF4444"
              bg="rgba(239,68,68,0.12)"
              border="rgba(239,68,68,0.3)"
            />
          ) : hasSamples ? (
            <Badge
              label="READY"
              color="#1D9E75"
              bg="rgba(29,158,117,0.12)"
              border="rgba(29,158,117,0.3)"
            />
          ) : (
            <Badge
              label="NO DATA"
              color="#555"
              bg="rgba(255,255,255,0.04)"
              border="rgba(255,255,255,0.08)"
            />
          )}
        </div>

        {hasSamples ? (
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "#1D9E75",
              marginTop: 4,
            }}
          >
            {sampleCount.toLocaleString()} samples recorded
          </div>
        ) : (
          <div style={{ marginTop: 6 }}>
            <div style={{ fontSize: 10, color: "#555", marginBottom: 6 }}>
              No session data yet. Record data first:
            </div>
            <button
              onClick={onOpenExport}
              style={{
                fontSize: 10,
                padding: "5px 10px",
                borderRadius: 6,
                border: "1px solid rgba(127,119,221,0.3)",
                background: "rgba(127,119,221,0.1)",
                color: "#7F77DD",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              → Open Data Export Panel
            </button>
          </div>
        )}
      </div>

      {/* Download section */}
      <div
        style={{
          fontSize: 10,
          color: "#555",
          letterSpacing: 0.8,
          textTransform: "uppercase",
          marginBottom: 8,
        }}
      >
        Download
      </div>

      <DownloadRow
        icon="🐍"
        label="Python Script (.py)"
        sublabel="Run with: python robosim_analysis.py"
        color="#3B82F6"
        onClick={handleDownloadPy}
      />

      <DownloadRow
        icon="📓"
        label="Jupyter Notebook (.ipynb)"
        sublabel="Open in JupyterLab or VS Code"
        color="#F59E0B"
        onClick={handleDownloadNotebook}
      />

      <DownloadRow
        icon="📄"
        label="README.txt"
        sublabel="Setup instructions + file manifest"
        color="#1D9E75"
        onClick={handleDownloadReadme}
      />

      {/* Divider */}
      <div
        style={{
          height: 1,
          background: "rgba(255,255,255,0.05)",
          margin: "10px 0",
        }}
      />

      {/* Download all */}
      <button
        onClick={handleDownloadAll}
        style={{
          width: "100%",
          padding: "10px 0",
          borderRadius: 10,
          border: "1px solid rgba(127,119,221,0.4)",
          background: "rgba(127,119,221,0.12)",
          color: "#7F77DD",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          letterSpacing: 0.5,
          transition: "all 0.2s ease",
          marginBottom: 12,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "rgba(127,119,221,0.22)";
          e.currentTarget.style.borderColor = "rgba(127,119,221,0.7)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "rgba(127,119,221,0.12)";
          e.currentTarget.style.borderColor = "rgba(127,119,221,0.4)";
        }}
      >
        ⬇ Download All Files
      </button>

      {/* Downloaded confirmation */}
      {downloaded.size > 0 && (
        <div
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            background: "rgba(29,158,117,0.08)",
            border: "1px solid rgba(29,158,117,0.2)",
            fontSize: 10,
            color: "#1D9E75",
            textAlign: "center",
          }}
        >
          ✓ {downloaded.size} file{downloaded.size > 1 ? "s" : ""} downloaded —
          place them in the same folder as your CSVs
        </div>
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
        Requires: numpy · pandas · matplotlib
        <br />
        Figures saved at 150 DPI — IEEE paper ready
      </div>
    </div>
  );
}
