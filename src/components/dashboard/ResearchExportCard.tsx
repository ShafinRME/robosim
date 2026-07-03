"use client";

import { useState, useTransition } from "react";
import { exportResearchData } from "@/app/actions/premium";

export default function ResearchExportCard() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleExport = () => {
    setError(null);
    startTransition(async () => {
      const result = await exportResearchData();

      if (!result.success || !result.data) {
        setError(result.error ?? "Export failed");
        return;
      }

      // Client-side download — data already validated/authorized server-side
      const blob = new Blob([result.data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `robosim-research-data-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  };

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 12,
        }}
      >
        <span style={{ fontSize: 20 }}>📊</span>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>
          Research Data Export
        </h3>
      </div>
      <p
        style={{
          fontSize: 12,
          color: "rgba(255,255,255,0.4)",
          marginBottom: 16,
        }}
      >
        Download your complete simulation history, tutorial progress, and test
        scores as JSON.
      </p>

      {error && (
        <div
          style={{
            fontSize: 12,
            color: "#EF4444",
            marginBottom: 12,
          }}
        >
          {error}
        </div>
      )}

      <button
        onClick={handleExport}
        disabled={isPending}
        style={{
          padding: "9px 20px",
          borderRadius: 9,
          border: "1px solid rgba(127,119,221,0.35)",
          background: "rgba(127,119,221,0.08)",
          color: "#7F77DD",
          fontSize: 13,
          fontWeight: 600,
          cursor: isPending ? "not-allowed" : "pointer",
          opacity: isPending ? 0.6 : 1,
        }}
      >
        {isPending ? "Preparing export..." : "⬇ Download JSON"}
      </button>
    </div>
  );
}
