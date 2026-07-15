"use client";

import { useState } from "react";
import { saveRobotDesign } from "@/app/actions/robotDesigns";
import { RobotConfig } from "@/types/robot";
import { BenchmarkReport } from "@/lib/benchmarkRunner";

interface SaveDesignButtonProps {
  config: RobotConfig;
  benchmarkReport: BenchmarkReport | null;
}

export default function SaveDesignButton({
  config,
  benchmarkReport,
}: SaveDesignButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    error?: string;
    isCustom?: boolean;
  } | null>(null);

  const hasBenchmark = benchmarkReport !== null;

  const handleSave = async () => {
    if (!name.trim()) return;
    setIsSaving(true);
    setResult(null);
    const res = await saveRobotDesign({
      name,
      description,
      config,
      benchmarkResults: benchmarkReport,
    });
    setResult(res);
    setIsSaving(false);
    if (res.success) {
      setName("");
      setDescription("");
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{
          padding: "4px 12px",
          borderRadius: "999px",
          background: "rgba(29,158,117,0.12)",
          border: "1px solid rgba(29,158,117,0.4)",
          color: "#1D9E75",
          fontSize: "10px",
          fontWeight: 600,
          cursor: "pointer",
          letterSpacing: 0.5,
          whiteSpace: "nowrap",
        }}
      >
        💾 Save Design
      </button>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        top: 120,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 100,
        width: 320,
        background: "rgba(10,10,10,0.95)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(29,158,117,0.35)",
        borderRadius: 14,
        padding: "18px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>
          Save Robot Design
        </span>
        <button
          onClick={() => setIsOpen(false)}
          style={{
            background: "none",
            border: "none",
            color: "rgba(255,255,255,0.4)",
            cursor: "pointer",
            fontSize: 14,
          }}
        >
          ✕
        </button>
      </div>

      {!hasBenchmark && (
        <div
          style={{
            fontSize: 11,
            color: "#FBBF24",
            background: "rgba(251,191,36,0.08)",
            border: "1px solid rgba(251,191,36,0.25)",
            borderRadius: 8,
            padding: "8px 10px",
            marginBottom: 12,
          }}
        >
          Run a benchmark suite first (Benchmark panel) — a saved design without
          benchmark results can&apos;t be used for the Tutorial 10 capstone
          requirement.
        </div>
      )}

      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 100))}
        placeholder="Design name (e.g. 'Compact 4-DOF Arm')"
        maxLength={100}
        style={{
          width: "100%",
          padding: "8px 10px",
          borderRadius: 8,
          border: "1px solid rgba(127,119,221,0.25)",
          background: "rgba(255,255,255,0.03)",
          color: "#fff",
          fontSize: 12,
          marginBottom: 8,
          boxSizing: "border-box",
        }}
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value.slice(0, 500))}
        placeholder="Design justification — why these DH parameters? (optional)"
        rows={3}
        maxLength={500}
        style={{
          width: "100%",
          padding: "8px 10px",
          borderRadius: 8,
          border: "1px solid rgba(127,119,221,0.25)",
          background: "rgba(255,255,255,0.03)",
          color: "#fff",
          fontSize: 12,
          marginBottom: 10,
          resize: "vertical",
          fontFamily: "inherit",
          boxSizing: "border-box",
        }}
      />

      {result && (
        <div
          style={{
            fontSize: 11,
            marginBottom: 10,
            padding: "8px 10px",
            borderRadius: 8,
            background: result.success
              ? "rgba(29,158,117,0.08)"
              : "rgba(239,68,68,0.08)",
            border: `1px solid ${result.success ? "rgba(29,158,117,0.25)" : "rgba(239,68,68,0.25)"}`,
            color: result.success ? "#1D9E75" : "#EF4444",
          }}
        >
          {result.success
            ? result.isCustom
              ? "✓ Saved! This is a genuinely custom design."
              : "✓ Saved — but note: these DH parameters match a stock robot exactly. The capstone requires a genuinely custom design."
            : result.error}
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={!name.trim() || isSaving}
        style={{
          width: "100%",
          padding: "9px 0",
          borderRadius: 9,
          border: "none",
          background:
            name.trim() && !isSaving
              ? "linear-gradient(135deg, #1D9E75, #167a5b)"
              : "rgba(29,158,117,0.2)",
          color: "#fff",
          fontSize: 12,
          fontWeight: 700,
          cursor: name.trim() && !isSaving ? "pointer" : "not-allowed",
        }}
      >
        {isSaving ? "Saving..." : "Save Design"}
      </button>
    </div>
  );
}
