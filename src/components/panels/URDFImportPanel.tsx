"use client";

import { useState, useCallback, useRef } from "react";
import { parseURDF, URDFParseResult } from "@/lib/urdfParser";
import { RobotConfig } from "@/types/robot";

// ─── Props ────────────────────────────────────────────────────────────────────

interface URDFImportPanelProps {
  onImport: (config: RobotConfig) => void;
  currentRobotName?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function URDFImportPanel({
  onImport,
  currentRobotName,
}: URDFImportPanelProps) {
  const [parseResult, setParseResult] = useState<URDFParseResult | null>(null);
  const [robotName, setRobotName] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ─── File processing ──────────────────────────────────────────────────────

  const processFile = useCallback(
    (file: File) => {
      if (!file.name.endsWith(".urdf") && !file.name.endsWith(".xml")) {
        setParseResult({
          success: false,
          config: null,
          errors: ["File must be a .urdf or .xml file."],
          warnings: [],
        });
        return;
      }

      setIsLoading(true);
      setFileName(file.name);

      const nameGuess = file.name
        .replace(/\.(urdf|xml)$/i, "")
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      if (!robotName) setRobotName(nameGuess);

      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const result = parseURDF(text, robotName || nameGuess);
        setParseResult(result);
        setIsLoading(false);
      };
      reader.onerror = () => {
        setParseResult({
          success: false,
          config: null,
          errors: ["Failed to read file."],
          warnings: [],
        });
        setIsLoading(false);
      };
      reader.readAsText(file);
    },
    [robotName],
  );

  // ─── Drop zone handlers ───────────────────────────────────────────────────

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleLoad = useCallback(() => {
    if (parseResult?.config) {
      // Apply robot name from input if user changed it
      const finalConfig: RobotConfig = {
        ...parseResult.config,
        name: robotName || parseResult.config.name,
      };
      onImport(finalConfig);
    }
  }, [parseResult, robotName, onImport]);

  const handleReset = useCallback(() => {
    setParseResult(null);
    setFileName(null);
    setRobotName("");
    setIsLoading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* Header */}
      <div style={{ marginBottom: 14 }}>
        <div
          style={{
            fontSize: 11,
            color: "rgba(255,255,255,0.35)",
            lineHeight: 1.5,
          }}
        >
          Load any standard ROS URDF file. Fixed joints are folded
          automatically. Serial chains only.
        </div>
      </div>

      {/* Current robot badge */}
      {currentRobotName && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginBottom: 12,
            padding: "6px 10px",
            borderRadius: 8,
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          <span style={{ fontSize: 10, color: "#555" }}>Active robot:</span>
          <span style={{ fontSize: 10, fontWeight: 600, color: "#D4537E" }}>
            {currentRobotName}
          </span>
        </div>
      )}

      {/* Drop Zone */}
      {!parseResult && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${isDragOver ? "rgba(212,83,126,0.7)" : "rgba(255,255,255,0.1)"}`,
            borderRadius: 12,
            padding: "32px 16px",
            textAlign: "center",
            cursor: "pointer",
            background: isDragOver
              ? "rgba(212,83,126,0.06)"
              : "rgba(255,255,255,0.02)",
            transition: "all 0.2s ease",
            marginBottom: 12,
          }}
        >
          <div style={{ fontSize: 28, marginBottom: 8 }}>📂</div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "#ccc",
              marginBottom: 4,
            }}
          >
            {isLoading ? "Reading file…" : "Drop URDF file here"}
          </div>
          <div style={{ fontSize: 10, color: "#555" }}>
            or click to browse · .urdf / .xml
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".urdf,.xml"
            onChange={handleFileChange}
            style={{ display: "none" }}
          />
        </div>
      )}

      {/* Parse result */}
      {parseResult && (
        <>
          {/* File info row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
              padding: "6px 10px",
              borderRadius: 8,
              background: parseResult.success
                ? "rgba(29,158,117,0.08)"
                : "rgba(239,68,68,0.08)",
              border: `1px solid ${parseResult.success ? "rgba(29,158,117,0.25)" : "rgba(239,68,68,0.25)"}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 14 }}>
                {parseResult.success ? "✅" : "❌"}
              </span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: parseResult.success ? "#1D9E75" : "#EF4444",
                }}
              >
                {fileName}
              </span>
            </div>
            <button
              onClick={handleReset}
              style={{
                fontSize: 10,
                padding: "2px 8px",
                borderRadius: 6,
                border: "1px solid rgba(255,255,255,0.1)",
                background: "rgba(255,255,255,0.05)",
                color: "#777",
                cursor: "pointer",
              }}
            >
              ✕ Clear
            </button>
          </div>

          {/* Success info */}
          {parseResult.success && parseResult.config && (
            <>
              {/* Stats grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                {[
                  { label: "DOF", value: parseResult.config.dof },
                  {
                    label: "Type",
                    value: parseResult.config.joints.some(
                      (j) => j.jointType === "prismatic",
                    )
                      ? "Mixed"
                      : "Revolute",
                  },
                  {
                    label: "Min angle",
                    value:
                      Math.min(
                        ...parseResult.config.joints.map((j) => j.min),
                      ).toFixed(1) + "°",
                  },
                  {
                    label: "Max angle",
                    value:
                      Math.max(
                        ...parseResult.config.joints.map((j) => j.max),
                      ).toFixed(1) + "°",
                  },
                ].map(({ label, value }) => (
                  <div
                    key={label}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 8,
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.06)",
                    }}
                  >
                    <div
                      style={{ fontSize: 9, color: "#555", marginBottom: 2 }}
                    >
                      {label}
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#D4537E",
                      }}
                    >
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Joint list */}
              <div style={{ marginBottom: 10 }}>
                <div
                  style={{
                    fontSize: 10,
                    color: "#666",
                    marginBottom: 6,
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                  }}
                >
                  Joints
                </div>
                <div
                  style={{
                    maxHeight: 140,
                    overflowY: "auto",
                    scrollbarWidth: "thin",
                    scrollbarColor: "rgba(212,83,126,0.2) transparent",
                  }}
                >
                  {parseResult.config.joints.map((joint, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "4px 0",
                        borderBottom: "1px solid rgba(255,255,255,0.03)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 9,
                            fontWeight: 700,
                            color: "#D4537E",
                            fontFamily: "monospace",
                            minWidth: 20,
                          }}
                        >
                          J{i + 1}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            color: "#aaa",
                            maxWidth: 140,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {joint.name}
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 9,
                            color: "#555",
                            fontFamily: "monospace",
                          }}
                        >
                          {joint.min.toFixed(0)}° → {joint.max.toFixed(0)}°
                        </span>
                        <span
                          style={{
                            fontSize: 8,
                            padding: "1px 5px",
                            borderRadius: 4,
                            background:
                              joint.jointType === "prismatic"
                                ? "rgba(216,90,48,0.15)"
                                : "rgba(127,119,221,0.15)",
                            color:
                              joint.jointType === "prismatic"
                                ? "#D85A30"
                                : "#7F77DD",
                            border: `1px solid ${joint.jointType === "prismatic" ? "rgba(216,90,48,0.3)" : "rgba(127,119,221,0.3)"}`,
                          }}
                        >
                          {joint.jointType === "prismatic" ? "PRIS" : "REV"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Robot name input */}
              <div style={{ marginBottom: 12 }}>
                <div
                  style={{
                    fontSize: 10,
                    color: "#666",
                    marginBottom: 4,
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                  }}
                >
                  Robot name
                </div>
                <input
                  value={robotName}
                  onChange={(e) => setRobotName(e.target.value)}
                  placeholder={parseResult.config.name}
                  style={{
                    width: "100%",
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8,
                    color: "#fff",
                    fontSize: 12,
                    padding: "8px 10px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.border =
                      "1px solid rgba(212,83,126,0.5)";
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.border =
                      "1px solid rgba(255,255,255,0.1)";
                  }}
                />
              </div>

              {/* Load button */}
              <button
                onClick={handleLoad}
                style={{
                  width: "100%",
                  padding: "10px 0",
                  borderRadius: 10,
                  border: "1px solid rgba(212,83,126,0.5)",
                  background: "rgba(212,83,126,0.15)",
                  color: "#D4537E",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  letterSpacing: 0.5,
                  transition: "all 0.2s ease",
                  marginBottom: 8,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(212,83,126,0.25)";
                  e.currentTarget.style.borderColor = "rgba(212,83,126,0.8)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(212,83,126,0.15)";
                  e.currentTarget.style.borderColor = "rgba(212,83,126,0.5)";
                }}
              >
                🤖 Load Robot into Simulator
              </button>
            </>
          )}

          {/* Errors */}
          {parseResult.errors.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              {parseResult.errors.map((err, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: 6,
                    padding: "6px 10px",
                    borderRadius: 6,
                    background: "rgba(239,68,68,0.08)",
                    border: "1px solid rgba(239,68,68,0.2)",
                    marginBottom: 4,
                    fontSize: 10,
                    color: "#EF4444",
                    lineHeight: 1.5,
                  }}
                >
                  <span>⛔</span>
                  <span>{err}</span>
                </div>
              ))}
            </div>
          )}

          {/* Warnings */}
          {parseResult.warnings.length > 0 && (
            <div>
              {parseResult.warnings.map((w, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: 6,
                    padding: "6px 10px",
                    borderRadius: 6,
                    background: "rgba(251,191,36,0.08)",
                    border: "1px solid rgba(251,191,36,0.2)",
                    marginBottom: 4,
                    fontSize: 10,
                    color: "#FBBF24",
                    lineHeight: 1.5,
                  }}
                >
                  <span>⚠️</span>
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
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
          lineHeight: 1.6,
          textAlign: "center",
        }}
      >
        Supports revolute · prismatic · continuous joints
        <br />
        Fixed joints folded into chain automatically
      </div>
    </div>
  );
}
